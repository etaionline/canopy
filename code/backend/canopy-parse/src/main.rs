use std::io::{self, Read};

fn main() {
    let mut buf = String::new();
    io::stdin().read_to_string(&mut buf).expect("stdin");
    print!("{}", canopy_parse::parse_dump_json(&buf));
}
