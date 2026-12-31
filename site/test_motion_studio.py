"""Check the canonical motion export and optional PWA cache policy."""
import hashlib
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPRITES = ROOT / "site/assets/tiny-ceo/motion-studio/sprites/v12"
NAMES = ["lulu", "coco", "dudu", "bibi", "crow", "myna", "lovebird", "pigeon"]
MOTIONS = {"right", "left", "front", "idle", "rest", "meh", "scritch", "work", "eat",
           "seed", "water", "melt", "sleep", "wiggle", "wiggleBack", "wiggleSide",
           "hop", "ticket", "stretch"}


class MotionStudioTest(unittest.TestCase):
    def setUp(self):
        self.manifest = json.loads((SPRITES / "manifest.json").read_text())

    def test_all_approved_frames_exist(self):
        self.assertEqual(self.manifest["version"], 12)
        self.assertEqual((self.manifest["frameWidth"], self.manifest["frameHeight"],
                          self.manifest["columns"]), (128, 96, 8))
        self.assertEqual(list(self.manifest["birds"]), NAMES)
        for name, bird in self.manifest["birds"].items():
            with self.subTest(bird=name):
                atlas = SPRITES / bird["atlas"]
                self.assertEqual(hashlib.sha256(atlas.read_bytes()).hexdigest(), bird["sha256"])
                self.assertEqual(set(bird["motions"]), MOTIONS)
                for timeline in bird["motions"].values():
                    self.assertTrue(timeline)
                    for pose, duration in timeline:
                        self.assertIn(str(pose), bird["frames"])
                        self.assertGreater(duration, 0)

    def test_cockatiel_side_wiggles_match_original(self):
        expected = [[24 + i % 2, 75 if i == 15 else 155] for i in range(16)]
        for name in NAMES[:4]:
            self.assertEqual(self.manifest["birds"][name]["motions"]["wiggleSide"], expected)

    def test_optional_atlases_are_not_precached(self):
        worker = (ROOT / "docs/sw.js").read_text()
        files = json.loads(re.search(r"const FILES = (\[.*?\]);", worker, re.S)[1])
        optional = json.loads(re.search(r"const OPTIONAL_FILES = (\[.*?\]);", worker, re.S)[1])
        self.assertEqual(set(optional), {
            f"assets/tiny-ceo/motion-studio/sprites/v12/{name}.webp" for name in NAMES
        })
        self.assertFalse(set(files) & set(optional))
        self.assertIn("assets/tiny-ceo/motion-studio/sprites/v12/manifest.json", files)
        self.assertIn("assets/tiny-ceo/motion-studio/studio.js", files)


if __name__ == "__main__":
    unittest.main()
