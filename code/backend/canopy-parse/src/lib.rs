//! Canopy dump compiler — the Rust engine that turns `du` / `stat` text into a file tree.
use serde::Serialize;
use std::collections::{HashMap, HashSet};
use wasm_bindgen::prelude::*;

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ParsedEntry {
    pub raw_size: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub mtime: Option<f64>,
    pub path: String,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileNode {
    pub id: String,
    pub name: String,
    pub path: String,
    pub raw_size: f64,
    pub size: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub mtime: Option<f64>,
    pub is_dir: bool,
    pub children: Vec<FileNode>,
    pub kind: String,
    pub warning: String,
    pub noise: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CompileResult {
    pub engine: String,
    pub entries: usize,
    pub skipped: usize,
    pub has_times: bool,
    pub guessed_unit: String,
    pub root: FileNode,
}

#[wasm_bindgen]
pub fn engine_name() -> String {
    "canopy-parse-rust".to_string()
}

#[wasm_bindgen]
pub fn parse_dump(text: &str) -> String {
    parse_dump_json(text)
}

pub fn parse_dump_json(text: &str) -> String {
    match compile(text, None) {
        Ok(result) => serde_json::to_string(&result).unwrap_or_else(|_| {
            "{\"error\":\"failed to encode tree\"}".to_string()
        }),
        Err(msg) => serde_json::json!({ "error": msg }).to_string(),
    }
}

pub fn compile(text: &str, unit_override: Option<&str>) -> Result<CompileResult, String> {
    let (entries, skipped, has_times, humanish) = parse_entries(text);
    if entries.is_empty() {
        let preview: Vec<&str> = text
            .lines()
            .map(str::trim)
            .filter(|l| !l.is_empty())
            .take(3)
            .collect();
        let msg = if preview.is_empty() {
            "Nothing parsed. Check the dump format — size, optional date, path.".to_string()
        } else {
            format!("Nothing parsed. First lines: {}", preview.join(" · "))
        };
        return Err(msg);
    }
    let unit = unit_override
        .map(|s| s.to_string())
        .unwrap_or_else(|| guess_unit(&entries, humanish));
    let root = build_tree(&entries, &unit);
    Ok(CompileResult {
        engine: engine_name(),
        entries: entries.len(),
        skipped,
        has_times,
        guessed_unit: unit,
        root,
    })
}

fn parse_entries(text: &str) -> (Vec<ParsedEntry>, usize, bool, usize) {
    let mut entries = Vec::new();
    let mut skipped = 0usize;
    let mut has_times = false;
    let mut humanish = 0usize;

    for raw in text.lines() {
        let line = raw.trim();
        if line.is_empty() {
            continue;
        }
        let lower = line.to_ascii_lowercase();
        if line.starts_with('#')
            || lower.starts_with("total ")
            || lower.contains("permission denied")
            || lower.starts_with("du:")
            || lower.starts_with("find:")
            || lower.starts_with("stat:")
        {
            skipped += 1;
            continue;
        }

        if let Some((entry, timed, human)) = parse_line(line) {
            if timed {
                has_times = true;
            }
            if human {
                humanish += 1;
            }
            entries.push(entry);
        } else {
            skipped += 1;
        }
    }
    (entries, skipped, has_times, humanish)
}

fn parse_line(line: &str) -> Option<(ParsedEntry, bool, bool)> {
    let (size_tok, rest) = split_first(line)?;
    if let Some(n) = parse_int_size(size_tok) {
        if let Some((date, after_date)) = take_date(rest) {
            if let Some((time, path_raw)) = take_time(after_date) {
                let path = clean_path(path_raw);
                if looks_like_path(&path) {
                    return Some((
                        ParsedEntry {
                            raw_size: n,
                            mtime: to_ms(&date, &time),
                            path,
                        },
                        true,
                        false,
                    ));
                }
            }
        }
        let path = clean_path(rest);
        if looks_like_path(&path) && !is_date_token(path.split_whitespace().next().unwrap_or("")) {
            return Some((
                ParsedEntry {
                    raw_size: n,
                    mtime: None,
                    path,
                },
                false,
                false,
            ));
        }
    }

    if let Some(n) = parse_human_size(size_tok) {
        if let Some((date, after_date)) = take_date(rest) {
            if let Some((time, path_raw)) = take_time(after_date) {
                let path = clean_path(path_raw);
                if looks_like_path(&path) {
                    return Some((
                        ParsedEntry {
                            raw_size: n,
                            mtime: to_ms(&date, &time),
                            path,
                        },
                        true,
                        true,
                    ));
                }
            }
        }
        let path = clean_path(rest);
        if looks_like_path(&path) {
            return Some((
                ParsedEntry {
                    raw_size: n,
                    mtime: None,
                    path,
                },
                false,
                true,
            ));
        }
    }
    None
}

fn split_first(line: &str) -> Option<(&str, &str)> {
    let line = line.trim_start();
    let i = line.find(|c: char| c.is_whitespace())?;
    Some((line[..i].trim(), line[i..].trim_start()))
}

fn parse_int_size(tok: &str) -> Option<f64> {
    if tok.is_empty() || !tok.bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    tok.parse::<f64>().ok()
}

fn parse_human_size(tok: &str) -> Option<f64> {
    let t = tok.trim();
    if t.is_empty() {
        return None;
    }
    let bytes = t.as_bytes();
    let mut i = 0;
    while i < bytes.len() && (bytes[i].is_ascii_digit() || bytes[i] == b'.') {
        i += 1;
    }
    if i == 0 {
        return None;
    }
    let n: f64 = t[..i].parse().ok()?;
    let unit = t[i..].trim().to_ascii_uppercase();
    let mul = if unit.starts_with('P') {
        1024f64.powi(5)
    } else if unit.starts_with('T') {
        1024f64.powi(4)
    } else if unit.starts_with('G') {
        1024f64.powi(3)
    } else if unit.starts_with('M') {
        1024f64.powi(2)
    } else if unit.starts_with('K') {
        1024.0
    } else if unit.is_empty() || unit == "B" {
        1.0
    } else {
        return None;
    };
    Some(n * mul)
}

fn take_date(s: &str) -> Option<(String, &str)> {
    let s = s.trim_start();
    if s.len() < 10 {
        return None;
    }
    let date = &s[..10];
    if !is_date_token(date) {
        return None;
    }
    Some((date.to_string(), s[10..].trim_start()))
}

fn is_date_token(s: &str) -> bool {
    let b = s.as_bytes();
    b.len() == 10
        && b[4] == b'-'
        && b[7] == b'-'
        && b[0..4].iter().all(|c| c.is_ascii_digit())
        && b[5..7].iter().all(|c| c.is_ascii_digit())
        && b[8..10].iter().all(|c| c.is_ascii_digit())
}

fn take_time(s: &str) -> Option<(String, &str)> {
    let s = s.trim_start();
    let end = s.find(char::is_whitespace).unwrap_or(s.len());
    let tok = &s[..end];
    if tok.len() != 5 && tok.len() != 8 {
        return None;
    }
    let b = tok.as_bytes();
    if b[2] != b':' {
        return None;
    }
    if tok.len() == 8 && b[5] != b':' {
        return None;
    }
    Some((tok.to_string(), s[end..].trim_start()))
}

fn to_ms(date: &str, time: &str) -> Option<f64> {
    let y: i32 = date[0..4].parse().ok()?;
    let m: u32 = date[5..7].parse().ok()?;
    let d: u32 = date[8..10].parse().ok()?;
    let hh: u32 = time[0..2].parse().ok()?;
    let mm: u32 = time[3..5].parse().ok()?;
    let ss: u32 = if time.len() >= 8 {
        time[6..8].parse().ok()?
    } else {
        0
    };
    Some(civil_to_unix_ms(y, m, d, hh, mm, ss) as f64)
}

/// Howard Hinnant civil-from-days, UTC.
fn civil_to_unix_ms(y: i32, m: u32, d: u32, hh: u32, mm: u32, ss: u32) -> i64 {
    let mut y = y;
    let m = m as i32;
    let d = d as i32;
    if m <= 2 {
        y -= 1;
    }
    let era = if y >= 0 { y } else { y - 399 } / 400;
    let yoe = (y - era * 400) as u32;
    let mp = ((m + if m > 2 { -3 } else { 9 }) as u32);
    let doy = (153 * mp + 2) / 5 + d as u32 - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    let days = (era as i64) * 146097 + doe as i64 - 719468;
    let secs = days * 86400 + hh as i64 * 3600 + mm as i64 * 60 + ss as i64;
    secs * 1000
}

fn clean_path(p: &str) -> String {
    let mut s = p.trim().to_string();
    if (s.starts_with('"') && s.ends_with('"') && s.len() >= 2)
        || (s.starts_with('\'') && s.ends_with('\'') && s.len() >= 2)
    {
        s = s[1..s.len() - 1].to_string();
    }
    s = s.replace("\\ ", " ");
    if s.len() > 1 {
        while s.ends_with('/') {
            s.pop();
        }
    }
    s
}

fn looks_like_path(s: &str) -> bool {
    if s.is_empty() {
        return false;
    }
    if s.starts_with('/') || s.starts_with('.') || s.starts_with('~') || s.contains('/') || s.contains('\\')
    {
        return true;
    }
    let low = s.to_ascii_lowercase();
    if low.starts_with("permission denied")
        || low.starts_with("du:")
        || low.starts_with("find:")
        || low.starts_with("stat:")
        || low.starts_with("cannot")
        || low.starts_with("total")
    {
        return false;
    }
    !s.contains("  ")
}

fn guess_unit(entries: &[ParsedEntry], humanish: usize) -> String {
    if entries.is_empty() {
        return "bytes".into();
    }
    if humanish as f64 > entries.len() as f64 * 0.3 {
        return "bytes".into();
    }
    let sizes: Vec<f64> = entries.iter().map(|e| e.raw_size).filter(|s| *s > 0.0).collect();
    if sizes.is_empty() {
        return "bytes".into();
    }
    let dir_like = sizes
        .iter()
        .filter(|s| {
            let v = **s as u64;
            matches!(v, 64 | 96 | 128 | 160 | 256)
        })
        .count();
    if dir_like as f64 > (12usize).min((sizes.len() as f64 * 0.08) as usize) as f64 {
        return "bytes".into();
    }
    let max = sizes.iter().cloned().fold(0.0, f64::max);
    let mut sorted = sizes.clone();
    sorted.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
    let median = sorted[sorted.len() / 2];
    if max > 5_000_000.0 {
        return "bytes".into();
    }
    if median < 400.0 && max < 200_000.0 {
        return "blocks1024".into();
    }
    "bytes".into()
}

fn raw_to_bytes(raw: f64, unit: &str) -> f64 {
    match unit {
        "blocks512" => raw * 512.0,
        "blocks1024" => raw * 1024.0,
        _ => raw,
    }
}

fn normalize_path(p: &str) -> String {
    let mut s = p.replace("//", "/");
    while s.contains("//") {
        s = s.replace("//", "/");
    }
    if s.len() > 1 {
        while s.ends_with('/') {
            s.pop();
        }
    }
    if s.is_empty() {
        "/".into()
    } else {
        s
    }
}

fn basename(path: &str) -> String {
    let clean = path.trim_end_matches('/');
    match clean.rfind('/') {
        Some(i) => clean[i + 1..].to_string(),
        None => clean.to_string(),
    }
}

fn parent_of(path: &str) -> Option<String> {
    if path == "/" || path.is_empty() {
        return None;
    }
    match path.rfind('/') {
        None => None,
        Some(0) => Some("/".into()),
        Some(i) => Some(path[..i].to_string()),
    }
}

fn common_prefix(paths: &[String]) -> String {
    if paths.is_empty() {
        return "/".into();
    }
    let split: Vec<Vec<String>> = paths
        .iter()
        .map(|p| {
            p.split('/')
                .enumerate()
                .filter(|(i, s)| !s.is_empty() || *i == 0)
                .map(|(_, s)| s.to_string())
                .collect()
        })
        .collect();
    let first = &split[0];
    let mut i = 0;
    while i < first.len() {
        let part = &first[i];
        if split.iter().all(|s| s.get(i) == Some(part)) {
            i += 1;
        } else {
            break;
        }
    }
    if i == 0 {
        return "/".into();
    }
    let joined = first[..i].join("/");
    if joined.starts_with('/') {
        joined
    } else {
        format!("/{joined}")
    }
}

fn empty_node(path: &str, is_dir: bool) -> FileNode {
    FileNode {
        id: path.to_string(),
        name: if path == "/" {
            "/".into()
        } else {
            let n = basename(path);
            if n.is_empty() { path.to_string() } else { n }
        },
        path: path.to_string(),
        raw_size: 0.0,
        size: 0.0,
        mtime: None,
        is_dir,
        children: vec![],
        kind: "other".into(),
        warning: "none".into(),
        noise: false,
    }
}

fn build_tree(entries: &[ParsedEntry], unit: &str) -> FileNode {
    let mut map: HashMap<String, FileNode> = HashMap::new();
    let paths: Vec<String> = entries.iter().map(|e| normalize_path(&e.path)).collect();
    let path_set: HashSet<String> = paths.iter().cloned().collect();

    let mut ensure = |map: &mut HashMap<String, FileNode>, path: &str, is_dir: bool| {
        let p = normalize_path(path);
        if let Some(existing) = map.get_mut(&p) {
            if is_dir {
                existing.is_dir = true;
            }
            return;
        }
        map.insert(p.clone(), empty_node(&p, is_dir));
    };

    for p in &paths {
        let parts: Vec<&str> = p.split('/').collect();
        let mut acc = String::new();
        for (i, part) in parts.iter().enumerate() {
            if i == parts.len() - 1 {
                break;
            }
            if i == 0 && part.is_empty() {
                acc = "/".into();
                ensure(&mut map, "/", true);
                continue;
            }
            acc = if acc == "/" {
                format!("/{part}")
            } else if acc.is_empty() {
                (*part).to_string()
            } else {
                format!("{acc}/{part}")
            };
            ensure(&mut map, &acc, true);
        }
        let leaf_is_dir = path_set.iter().any(|other| other != p && other.starts_with(&format!("{p}/")));
        ensure(&mut map, p, leaf_is_dir);
    }

    for e in entries {
        let p = normalize_path(&e.path);
        ensure(&mut map, &p, false);
        if let Some(node) = map.get_mut(&p) {
            node.raw_size = node.raw_size.max(e.raw_size);
            node.size = raw_to_bytes(node.raw_size, unit);
            if let Some(mt) = e.mtime {
                if node.mtime.map(|cur| mt > cur).unwrap_or(true) {
                    node.mtime = Some(mt);
                }
            }
        }
    }

    let keys: Vec<String> = map.keys().cloned().collect();
    for path in keys {
        if let Some(parent) = parent_of(&path) {
            if parent == path {
                continue;
            }
            if !map.contains_key(&parent) {
                ensure(&mut map, &parent, true);
            }
        }
    }

    // Attach children by moving nodes out — build adjacency first.
    let mut kids: HashMap<String, Vec<String>> = HashMap::new();
    let keys: Vec<String> = map.keys().cloned().collect();
    for path in &keys {
        if let Some(parent) = parent_of(path) {
            if parent != *path && map.contains_key(&parent) {
                kids.entry(parent).or_default().push(path.clone());
            }
        }
    }

    let prefix = common_prefix(&paths);
    let root_id = if map.contains_key(&prefix) {
        prefix
    } else if map.contains_key("/") {
        "/".into()
    } else {
        let tops: Vec<String> = keys
            .iter()
            .filter(|p| parent_of(p).map(|par| !map.contains_key(&par)).unwrap_or(true))
            .cloned()
            .collect();
        let mut snap = empty_node("{snapshot}", true);
        snap.name = "snapshot".into();
        snap.id = "{snapshot}".into();
        for t in tops {
            if let Some(n) = assemble(&mut map, &kids, &t, unit) {
                snap.children.push(n);
            }
        }
        finalize(&mut snap);
        return snap;
    };

    assemble(&mut map, &kids, &root_id, unit).unwrap_or_else(|| empty_node(&root_id, true))
}

fn assemble(
    map: &mut HashMap<String, FileNode>,
    kids: &HashMap<String, Vec<String>>,
    id: &str,
    unit: &str,
) -> Option<FileNode> {
    let mut node = map.remove(id)?;
    if let Some(child_ids) = kids.get(id) {
        for cid in child_ids {
            if let Some(child) = assemble(map, kids, cid, unit) {
                node.children.push(child);
            }
        }
    }
    node.children
        .sort_by(|a, b| b.size.partial_cmp(&a.size).unwrap_or(std::cmp::Ordering::Equal).then(a.name.cmp(&b.name)));
    finalize(&mut node);
    let _ = unit;
    Some(node)
}

fn finalize(node: &mut FileNode) -> f64 {
    if !node.children.is_empty() {
        node.is_dir = true;
    }
    let mut sum = 0.0;
    let mut latest = node.mtime.unwrap_or(0.0);
    for c in &mut node.children {
        sum += finalize(c);
        if let Some(mt) = c.mtime {
            if mt > latest {
                latest = mt;
            }
        }
    }
    if node.is_dir {
        node.size = node.size.max(sum);
        if latest > 0.0 {
            node.mtime = Some(latest);
        }
    }
    node.kind = kind_of(&node.name, node.is_dir, node.size).into();
    node.warning = warning_of(&node.path).into();
    node.noise = is_noise_path(&node.path);
    node.size
}

fn ext_of(name: &str) -> &str {
    match name.rfind('.') {
        Some(i) if i > 0 => &name[i + 1..],
        _ => "",
    }
}

fn kind_of(name: &str, is_dir: bool, size: f64) -> &'static str {
    if is_dir {
        return "folder";
    }
    if size == 0.0 {
        return "zero";
    }
    let ext = ext_of(name).to_ascii_lowercase();
    match ext.as_str() {
        "jpg" | "jpeg" | "png" | "gif" | "webp" | "heic" | "heif" | "tif" | "tiff" | "raw" | "cr2"
        | "nef" | "dng" | "bmp" | "svg" | "psd" | "ai" => "image",
        "mp4" | "mov" | "mkv" | "avi" | "webm" | "m4v" | "wmv" | "mpg" | "mpeg" | "m2ts" => "video",
        "mp3" | "wav" | "flac" | "aac" | "aiff" | "ogg" | "m4a" | "wma" | "aif" => "audio",
        "pdf" | "doc" | "docx" | "txt" | "rtf" | "md" | "pages" | "odt" | "xls" | "xlsx" | "csv"
        | "ppt" | "pptx" | "key" | "numbers" => "document",
        "js" | "ts" | "tsx" | "jsx" | "py" | "rs" | "go" | "c" | "h" | "cpp" | "cc" | "java" | "rb"
        | "php" | "swift" | "kt" | "cs" | "sh" | "zsh" | "sql" | "html" | "css" | "scss" | "json"
        | "yml" | "yaml" | "toml" | "lock" | "vue" | "svelte" => "code",
        "zip" | "tar" | "gz" | "tgz" | "bz2" | "xz" | "7z" | "rar" | "zst" => "archive",
        "dmg" | "iso" | "img" | "vmdk" | "qcow2" | "vdi" | "sparseimage" | "sparsebundle" => "disk",
        "pkg" | "deb" | "rpm" | "apk" | "ipa" | "appx" | "msi" | "exe" => "package",
        _ => "other",
    }
}

fn warning_of(path: &str) -> &'static str {
    if is_system_path(path) {
        return "system";
    }
    let p = path;
    if contains_seg(p, &[".ssh", ".gnupg", ".aws", ".kube"])
        || p.contains("/.env")
        || p.ends_with(".pem")
        || p.ends_with(".p12")
        || p.ends_with(".key")
        || p.contains("id_rsa")
        || p.contains("id_ed25519")
        || p.contains("login.keychain")
    {
        return "secret";
    }
    if contains_seg(p, &["Documents", "Pictures", "Photos", "Movies", "Music", "Desktop", "Downloads"])
        || p.contains("Library/Mail")
    {
        return "data";
    }
    "none"
}

fn is_system_path(path: &str) -> bool {
    path.starts_with("/usr/")
        || path == "/usr"
        || path.starts_with("/bin/")
        || path == "/bin"
        || path.starts_with("/sbin/")
        || path.starts_with("/System/")
        || path.starts_with("/etc/")
        || path == "/etc"
        || path.starts_with("/proc/")
        || path.starts_with("/dev/")
        || path.starts_with("/boot/")
        || path.starts_with("/lib/")
        || path.starts_with("/lib64/")
        || path.starts_with("/Library/Developer")
        || path.starts_with("/System/Library")
        || path.starts_with("/usr/src")
        || path.starts_with("/usr/lib")
        || path.starts_with("/usr/include")
}

fn is_noise_path(path: &str) -> bool {
    contains_seg(
        path,
        &[
            "node_modules",
            ".git",
            "__pycache__",
            ".cache",
            "Caches",
            "DerivedData",
            ".Trash",
            "Trash",
            ".next",
            "dist",
            "build",
            "target",
            "Pods",
            ".gradle",
            ".npm",
            ".yarn",
        ],
    ) || path.contains("Library/Caches")
        || path.contains("linux-headers")
        || path.contains("CommandLineTools")
        || path.contains("Library/Developer")
}

fn contains_seg(path: &str, segs: &[&str]) -> bool {
    for s in segs {
        if path == *s {
            return true;
        }
        let a = format!("/{s}/");
        let b = format!("/{s}");
        if path.contains(&a) || path.ends_with(&b) || path.starts_with(&format!("{s}/")) {
            return true;
        }
    }
    false
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_gnu_time() {
        let t = "0 2026-07-31 20:56 /usr/src/linux-headers/include/config/MLX4_EN\n386 2025-04-19 03:18 /Library/Developer/foo.tbd\n";
        let r = compile(t, None).unwrap();
        assert!(r.entries >= 2);
        assert!(r.has_times);
        assert_eq!(r.engine, "canopy-parse-rust");
    }
}
