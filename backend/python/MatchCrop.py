"""Find whether an image is a cropped, zoomed or edited copy of other images.

Uses ORB keypoints (small distinctive spots in the picture) and checks that the
matching spots line up geometrically (RANSAC). A cropped copy still shares many
spots in the same layout with its original; unrelated pictures share almost none.

Usage: python MatchCrop.py <new_image> <candidates.json>
candidates.json: [{"id": 12, "path": "C:/.../Arts/file-1.png"}, ...]
Prints JSON: {"matches": [{"id": 12, "inliers": 106}, ...]}  (best first)
"""
import json
import sys

try:
    import cv2
    import numpy as np
except ImportError:
    print(json.dumps({"error": "opencv-python-headless is not installed"}))
    sys.exit(0)

MAX_SIDE = 800
MIN_INLIERS = 12  # report anything above noise; the server decides what counts


def load(path):
    img = cv2.imread(path, cv2.IMREAD_GRAYSCALE)
    if img is None:
        return None
    h, w = img.shape
    scale = MAX_SIDE / max(h, w)
    if scale < 1:
        img = cv2.resize(img, (int(w * scale), int(h * scale)))
    return img


def features(orb, img):
    return orb.detectAndCompute(img, None)


def inliers(f1, f2, matcher):
    k1, d1 = f1
    k2, d2 = f2
    if d1 is None or d2 is None or len(k1) < 8 or len(k2) < 8:
        return 0
    pairs = matcher.knnMatch(d1, d2, k=2)
    good = [p[0] for p in pairs if len(p) == 2 and p[0].distance < 0.75 * p[1].distance]
    if len(good) < 8:
        return len(good)
    src = np.float32([k1[m.queryIdx].pt for m in good]).reshape(-1, 1, 2)
    dst = np.float32([k2[m.trainIdx].pt for m in good]).reshape(-1, 1, 2)
    _, mask = cv2.findHomography(src, dst, cv2.RANSAC, 5.0)
    return int(mask.sum()) if mask is not None else 0


def main():
    if len(sys.argv) != 3:
        print(json.dumps({"error": "usage: MatchCrop.py <new_image> <candidates.json>"}))
        return
    new_img = load(sys.argv[1])
    if new_img is None:
        print(json.dumps({"error": "could not read the new image"}))
        return
    with open(sys.argv[2], encoding="utf-8") as f:
        candidates = json.load(f)

    orb = cv2.ORB_create(nfeatures=1500)
    matcher = cv2.BFMatcher(cv2.NORM_HAMMING)
    new_f = features(orb, new_img)
    new_flip = features(orb, cv2.flip(new_img, 1))  # mirrored copies too

    found = []
    for c in candidates:
        img = load(c["path"])
        if img is None:
            continue
        f = features(orb, img)
        n = max(inliers(new_f, f, matcher), inliers(new_flip, f, matcher))
        if n >= MIN_INLIERS:
            found.append({"id": c["id"], "inliers": n})

    found.sort(key=lambda m: -m["inliers"])
    print(json.dumps({"matches": found[:5]}))


if __name__ == "__main__":
    main()