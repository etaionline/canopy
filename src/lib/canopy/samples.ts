type Row = { size: number; date: string; path: string };

function dump(rows: Row[]): string {
  return rows.map((r) => `${r.size} ${r.date} ${r.path}`).join("\n");
}

function file(size: number, date: string, path: string): Row {
  return { size, date, path };
}

export const SAMPLE_META = {
  home: {
    id: "home",
    title: "Home folder",
    blurb: "Documents, photos, a movie, node_modules, caches, and a key.",
  },
  vps: {
    id: "vps",
    title: "Linux VPS",
    blurb: "Web root, docker overlay, logs, and a home you actually care about.",
  },
  graveyard: {
    id: "graveyard",
    title: "Recovered drive",
    blurb: "Old photos, iPhoto library, disk images, and a lot of noise.",
  },
} as const;

export type SampleId = keyof typeof SAMPLE_META;

export function sampleDump(id: SampleId): string {
  if (id === "vps") return dump(vpsRows());
  if (id === "graveyard") return dump(graveyardRows());
  return dump(homeRows());
}

function homeRows(): Row[] {
  const root = "/Users/atlas";
  const rows: Row[] = [];
  const add = (size: number, date: string, path: string) => rows.push(file(size, date, path));

  add(4200, "2026-08-12 09:14", `${root}/.zshrc`);
  add(880, "2026-03-02 18:01", `${root}/.ssh/config`);
  add(1678, "2024-11-09 11:20", `${root}/.ssh/id_ed25519`);
  add(412, "2024-11-09 11:20", `${root}/.ssh/id_ed25519.pub`);

  add(240_000, "2026-08-01 16:40", `${root}/Documents/Fourth-Dimension-draft.pdf`);
  add(18_400, "2026-07-22 10:02", `${root}/Documents/notes/geometry.md`);
  add(9_200, "2026-06-18 21:11", `${root}/Documents/notes/sine-helices.md`);
  add(2_200_000, "2025-12-02 08:33", `${root}/Documents/taxes/2024-return.pdf`);
  add(640_000, "2026-01-14 19:02", `${root}/Documents/pitch/trades-saas.pdf`);
  add(88_000, "2026-05-16 13:40", `${root}/Documents/pitch/deck-notes.txt`);

  for (let i = 1; i <= 8; i++) {
    add(3_200_000 + i * 140_000, `2025-0${(i % 9) + 1}-1${i % 8} 14:0${i % 6}`, `${root}/Pictures/2025/IMG_10${i}.heic`);
  }
  for (let i = 1; i <= 6; i++) {
    add(4_800_000 + i * 90_000, `2024-07-0${i} 11:2${i}`, `${root}/Pictures/2024/DSC_00${i}.jpg`);
  }
  add(28_000_000, "2023-11-27 16:02", `${root}/Pictures/family/mom-imac-recovery.png`);

  add(1_880_000_000, "2026-04-03 22:10", `${root}/Movies/ECHO-rough-cut.mov`);
  add(420_000_000, "2025-09-18 20:44", `${root}/Movies/clips/wired-like-fire.mp4`);
  add(12_000_000, "2026-02-02 09:18", `${root}/Music/sessions/glitch-scratch.wav`);
  add(8_400_000, "2025-08-21 17:03", `${root}/Music/sessions/piano-barn.aiff`);

  add(680_000_000, "2026-08-20 07:55", `${root}/Downloads/ubuntu-24.04.iso`);
  add(92_000_000, "2026-08-11 12:19", `${root}/Downloads/daisy-installer.dmg`);
  add(14_000_000, "2026-07-30 18:02", `${root}/Downloads/invoice-old.pdf`);
  add(3_300, "2026-08-22 23:41", `${root}/Downloads/Untitled.txt`);

  add(2100, "2026-08-18 11:02", `${root}/Projects/webapp/package.json`);
  add(8400, "2026-08-18 11:40", `${root}/Projects/webapp/src/app.tsx`);
  add(2200, "2026-08-18 11:40", `${root}/Projects/webapp/src/styles.css`);
  add(19_000, "2026-08-17 09:12", `${root}/Projects/webapp/src/lib/parse.ts`);
  add(240_000_000, "2026-08-18 11:02", `${root}/Projects/webapp/node_modules/react/index.js`);
  add(88_000_000, "2026-08-18 11:02", `${root}/Projects/webapp/node_modules/three/build/three.module.js`);
  add(41_000_000, "2026-08-18 11:02", `${root}/Projects/webapp/node_modules/lodash/lodash.js`);
  add(12_000_000, "2026-08-18 11:02", `${root}/Projects/webapp/node_modules/.cache/vite/pkg`);

  add(540_000_000, "2026-08-23 03:11", `${root}/Library/Caches/com.apple.Safari/Cache.db`);
  add(120_000_000, "2026-08-21 14:02", `${root}/Library/Caches/pip/wheels.bin`);
  add(33_000_000, "2026-08-19 08:08", `${root}/.Trash/old-backup.zip`);
  add(2_200_000, "2025-01-03 10:10", `${root}/.Trash/screenshot.png`);

  add(1_100_000, "2026-07-10 16:44", `${root}/Desktop/canopy-notes.pdf`);
  add(440, "2026-08-24 06:02", `${root}/Desktop/.DS_Store`);
  return rows;
}

function vpsRows(): Row[] {
  const rows: Row[] = [];
  const add = (size: number, date: string, path: string) => rows.push(file(size, date, path));
  add(2200, "2026-08-01 00:11", "/home/atlas/.bashrc");
  add(4100, "2026-07-02 12:00", "/home/atlas/.ssh/authorized_keys");
  add(88_000_000, "2026-08-20 04:02", "/home/atlas/apps/site/dist/bundle.js");
  add(12_000, "2026-08-20 04:02", "/home/atlas/apps/site/src/index.ts");
  add(4_400, "2026-08-20 04:02", "/home/atlas/apps/site/src/server.ts");
  add(310_000_000, "2026-08-19 11:18", "/home/atlas/apps/site/node_modules/next/dist/server.js");
  add(1_200_000_000, "2026-08-22 02:40", "/var/lib/docker/overlay2/abc123/diff/app.img");
  add(880_000_000, "2026-08-21 22:11", "/var/lib/docker/overlay2/def456/diff/layer");
  add(240_000_000, "2026-08-23 06:01", "/var/log/nginx/access.log");
  add(91_000_000, "2026-08-23 06:01", "/var/log/syslog");
  add(12_000_000, "2026-08-12 09:00", "/var/www/html/index.html");
  add(44_000_000, "2026-05-02 10:10", "/var/www/html/assets/hero.jpg");
  add(0, "2026-07-31 20:56", "/usr/src/linux-headers-6.8.0-138-generic/include/config/MLX4_EN");
  add(0, "2026-07-31 20:56", "/usr/src/linux-headers-6.8.0-138-generic/include/config/CUSE");
  add(0, "2026-07-31 20:56", "/usr/src/linux-headers-6.8.0-138-generic/include/config/HID_GENERIC");
  add(2_200, "2026-07-31 20:56", "/usr/src/linux-headers-6.8.0-138-generic/Makefile");
  add(18_000_000, "2026-01-14 08:00", "/usr/bin/python3.12");
  add(6_200_000, "2026-01-14 08:00", "/usr/bin/bash");
  add(1_400, "2026-08-02 11:11", "/etc/nginx/nginx.conf");
  add(880, "2026-03-01 09:00", "/etc/passwd");
  add(55_000_000, "2026-08-10 14:22", "/home/atlas/backups/pg.dump");
  add(3_300_000, "2026-08-15 19:40", "/home/atlas/media/cover.png");
  return rows;
}

function graveyardRows(): Row[] {
  const root = "/Volumes/Recovered";
  const rows: Row[] = [];
  const add = (size: number, date: string, path: string) => rows.push(file(size, date, path));
  for (let i = 1; i <= 10; i++) {
    add(5_200_000 + i * 200_000, `2018-0${(i % 9) + 1}-1${i % 9} 13:1${i % 6}`, `${root}/Pictures/iPhoto Library/Masters/2018/IMG_${2000 + i}.jpg`);
  }
  add(64_000_000_000, "2016-11-27 10:00", `${root}/Backups/TimeMachine.sparsebundle/token`);
  add(18_000_000_000, "2019-04-02 18:22", `${root}/Images/clone-2019.dmg`);
  add(2_400_000_000, "2020-01-11 09:09", `${root}/Old Mac/Users/mom/Pictures/Photos Library.photoslibrary/database`);
  add(120_000_000, "2017-08-08 12:00", `${root}/Old Mac/Users/dad/Documents/letters.doc`);
  add(44_000, "2015-11-27 16:01", `${root}/Old Mac/Users/dad/Documents/mortgage.pdf`);
  add(880_000_000, "2021-03-03 04:04", `${root}/Caches/Google/Chrome/Cache/data_3`);
  add(220_000_000, "2021-03-03 04:11", `${root}/Caches/com.apple.iTunes/tmp`);
  add(1, "2022-02-02 02:02", `${root}/._Pictures`);
  add(0, "2014-01-01 00:00", `${root}/lost+found/placeholder`);
  add(9_900_000, "2016-06-06 06:06", `${root}/Downloads/setup.exe`);
  add(340_000, "2018-12-24 19:19", `${root}/Documents/recipes.pdf`);
  add(72_000_000, "2019-09-09 09:09", `${root}/Movies/home-video.avi`);
  add(15_000_000, "2020-05-05 15:15", `${root}/Projects/abandoned/node_modules/left-pad/index.js`);
  return rows;
}

export const COMMANDS = {
  linuxFull: "du -a --time --time-style=long-iso /home/$USER > canopy.du",
  linuxSurface: "du -d 1 --time --time-style=long-iso /home/$USER",
  macFull:
    "find \"$HOME\" -exec stat -f '%z\\t%Sm\\t%N' -t '%Y-%m-%d %H:%M' {} + > canopy.du",
  macSurface: "du -d 1 -h \"$HOME\"",
} as const;
