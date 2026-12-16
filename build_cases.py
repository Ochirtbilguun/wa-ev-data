"""Export the shared Python module and static cases from the project's notebook."""

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parent


def artifacts():
    notebook = json.loads((ROOT / "kindred_introductions.ipynb").read_text(encoding="utf-8"))
    core_cells = [
        "".join(cell["source"]).strip()
        for cell in notebook["cells"]
        if cell["cell_type"] == "code" and "kindred-core" in cell["metadata"].get("tags", [])
    ]
    if not core_cells:
        raise ValueError("The notebook contains no tagged kindred-core code cells.")
    header = '"""Shared Kindred model. Edit tagged cells in kindred_introductions.ipynb and rebuild."""'
    source = "\n\n\n".join([header, *core_cells]) + "\n"
    namespace = {"__name__": "kindred_model"}
    exec(compile(source, "kindred_model.py", "exec"), namespace)
    cases = json.dumps(namespace["build_demo_cases"](), indent=2, ensure_ascii=False) + "\n"
    return {"kindred_model.py": source.encode("utf-8"), "cases.json": cases.encode("utf-8")}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Check existing files without writing.")
    args = parser.parse_args()
    mismatches = []
    for name, data in artifacts().items():
        target = ROOT / name
        if args.check:
            if not target.is_file() or target.read_bytes() != data:
                mismatches.append(name)
        else:
            target.write_bytes(data)
            print(f"Built {name}")
    if mismatches:
        parser.exit(1, "Rebuild these files using python build_cases.py: " + ", ".join(mismatches) + "\n")
    if args.check:
        print("The shared module and all static cases match the notebook.")


if __name__ == "__main__":
    main()
