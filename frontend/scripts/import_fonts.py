"""Import exact CT5K fonts from the two supplied Google Fonts ZIP archives."""
from pathlib import Path
from zipfile import ZipFile
import argparse

FONTS = [
  [
    "MuseoModerno",
    "museomoderno",
    "MuseoModerno-VariableFont_wght.ttf",
    "OFL.txt"
  ],
  [
    "Raleway",
    "raleway",
    "Raleway/Raleway-VariableFont_wght.ttf",
    "Raleway/OFL.txt"
  ],
  [
    "Roboto",
    "roboto",
    "Roboto/Roboto-VariableFont_wdth,wght.ttf",
    "Roboto/OFL.txt"
  ],
  [
    "Inter",
    "inter",
    "Inter/Inter-VariableFont_opsz,wght.ttf",
    "Inter/OFL.txt"
  ],
  [
    "Be Vietnam Pro",
    "be-vietnam-pro-400",
    "Be_Vietnam_Pro/BeVietnamPro-Regular.ttf",
    "Be_Vietnam_Pro/OFL.txt"
  ],
  [
    "Be Vietnam Pro",
    "be-vietnam-pro-500",
    "Be_Vietnam_Pro/BeVietnamPro-Medium.ttf",
    "Be_Vietnam_Pro/OFL.txt"
  ],
  [
    "Be Vietnam Pro",
    "be-vietnam-pro-600",
    "Be_Vietnam_Pro/BeVietnamPro-SemiBold.ttf",
    "Be_Vietnam_Pro/OFL.txt"
  ],
  [
    "Be Vietnam Pro",
    "be-vietnam-pro-700",
    "Be_Vietnam_Pro/BeVietnamPro-Bold.ttf",
    "Be_Vietnam_Pro/OFL.txt"
  ]
]

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("main_zip", type=Path)
    parser.add_argument("museo_zip", type=Path)
    args = parser.parse_args()
    dest = Path(__file__).resolve().parents[1] / "src" / "assets" / "fonts"
    files = {}
    with ZipFile(args.main_zip) as main, ZipFile(args.museo_zip) as museo:
        for name, slug, source, license_path in FONTS:
            archive = museo if name == "MuseoModerno" else main
            data = archive.read(source)
            license_data = archive.read(license_path)
            if data[:4] not in (b"\x00\x01\x00\x00", b"OTTO"):
                raise ValueError(f"Invalid font: {source}")
            if b"SIL Open Font License" not in license_data:
                raise ValueError(f"Missing OFL: {source}")
            files[slug + ".ttf"] = data
            files[name.lower().replace(" ", "-") + ".OFL.txt"] = license_data
    dest.mkdir(parents=True, exist_ok=True)
    for filename, data in files.items():
        (dest / filename).write_bytes(data)
    print(f"Imported {len(FONTS)} font files and 5 licenses ({sum(map(len, files.values())):,} bytes).")

if __name__ == "__main__":
    main()
