"""Mount the verification probe in the isolated Metro workspace."""

import argparse
import json
from pathlib import Path
import shutil


def prepare(isolated):
    scripts = Path(__file__).resolve().parent
    app = scripts.parents[1]
    if isolated.is_relative_to(app.parent):
        raise RuntimeError("Use an isolated app directory outside the Linub workspace.")
    config = json.loads((isolated / "app.json").read_text(encoding="utf-8"))
    if config["expo"]["android"]["package"] != "dev.linub.p2aiv":
        raise RuntimeError("The overlay requires the independent P2-A-IV Android application ID.")
    layout_path = Path("src/app/_layout.tsx")
    layout = (app / layout_path).read_text(encoding="utf-8")
    if layout.count("    <Stack screenOptions=") != 1 or layout.count("    </Stack>") != 1:
        raise RuntimeError("The stack changed; check the temporary probe placement.")
    layout = layout.replace("    <Stack screenOptions=", "    <><Stack screenOptions=")
    layout = layout.replace("    </Stack>", "    </Stack><LocalServiceCheck /></>")
    shutil.copyfile(scripts / "ServiceProbe.tsx", isolated / "src/dev/ServiceProbe.tsx")
    mount = """
function LocalServiceCheck() {
  if (__DEV__ && process.env.EXPO_PUBLIC_LINUB_SERVICE_AUTH_CHECK === '1') {
    const { ServiceProbe } = require('@/dev/ServiceProbe') as typeof import('@/dev/ServiceProbe');
    return <ServiceProbe />;
  }
  return null;
}
"""
    (isolated / layout_path).write_text(layout + mount, encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("isolated_app", type=lambda value: Path(value).resolve(strict=True))
    prepare(parser.parse_args().isolated_app)
