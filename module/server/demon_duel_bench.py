"""Global reserve card recognition. Only compact appearance signatures are stored."""

# English card labels checked against the corresponding shop portraits.
# 277 comparisons packed into 35 bytes, without screenshots or player data.
_SIGNATURES = {
    "Fengyang": "f27037101c3b2c4a3039003407ff8e8f87830329acecdd6de86cbc6080218431184200",
    "Hakuro": "bfb83a00910fcc8180bf80ffff8a834ec9059b1b1c293dd7f9dbbb421002e652100008",
    "Hana": "800f3ba07303e922206880389ffaa0abab83a6a5a7aeae37b5553000c6318c230c0400",
    "Kanihime": "f015ffd40c14749801ff80bc07db1e1f3f1d3a2b27cf1cd624e47dffefffffffbdef18",
    "Kanko": "ef9fffbbc0200a0280de00381f8989cd6d3e9fdf457dae8ba56d3c739ce12b739c6000",
    "Kaoru": "ff0f3f0c43635e0200ff803cff0b3baf8f0f0e8d4cd3dde6fcf67c629ce73ce71c6318",
    "Kappa": "fbb7c7604007187810ff803c1fca064d6b3bbb31bbb72d7b7a3d984004210800000000",
    "Komatsu": "be13b07b8c2980601be3003c7f0b4f0dcd472152ce0fbdbf3f7c7f69cef7ac37bdcf38",
    "Koroka": "b79d2e197e70087200f401fbfffb131e1e0675296f3f34a6bdfdf6b9ceffec50000000",
    "Kujaku-Myoo": "dc3e3b5840013cfeb8f000781f887a7b3b2b23656dffcdc7f7dd9c6084200210000000",
    "Kujira": "f5bffb204ff00c0002fc00389ffc66eeaf3f1e8f9677ee9535572d6800000000000000",
    "Kuro": "be97f8c8280c40407eff80381f8aa68f4d4f6af172d7cb57d5bd1200842004f7880000",
    "Kusa": "ef0fffe44123ef063036003f1ffa792bab2dafcda9f97cbaefaf2c6000200006000000",
    "Miketsu": "e69ffad8c401f80300f400391ffb3e9f1f471e5f2fe77cb6d69e3c756bfec691082318",
    "Onikiri": "fd16e6460607f0dc04f380301ffaf5bdb33332232f2fafa3a16da86084200840004200",
    "Otakemaru": "e8f633ec7330e007012e00300fea495d313938eece6efe565a3d9fffffa56f79c63088",
    "Satori": "ff8767cc0ca08c82f0e7003eff79a62f1f0f8b47673f3caf9f5f5fffef779ad2908000",
    "Senhime": "cdb23f303430600000f180181e0e8f8f8f173defcfd79d9f3cbe7af4e4a99ce8000010",
    "Shuten Doji": "fe9fb1002c19071c06fe80381f1b2b5f1713032f3dbfefc787c75fffffffde7b8ee718",
    "Tanuki": "e087adc18000e12807fc80129ffbc3634687b6b6bf99fdb4f0ddfe7bdef7bdef8f2000",
    "Trueself Mio": "be3dbbe010218c0286f001b81e0ac7ce4f0696ce2f3fbffffffc7319cb39ce33002210",
    "Ubume": "fc1d13107051d87e00f8803b1ffbab2c0f1a5fad6f674f567dadb840c2098c1018c600",
    "Yamakaze": "cf8ddf9f8f002000067f803e7f9b89c3cb8b8644a695eda9e96fbb7bde677af39deb00",
    "Yamausagi": "ef0fa8e086259406c2ff803c1f3a8b8f0f4f8d8fd71f4f5f8ece6f7ac7799e30000000",
    "Yamawaro": "fc1132007079400606fc80fa1ffb070e8f0f4eae9eb7ed87ed6f8e73ce31def39c6310",
    "Yuki": "ff19e90030061e00043883d937cd9f1e4d4d4fabd4e8cd37c9d74c62a432900004ad00",
    "Shiki": "fef1b70026183404003000fb9f0f2e1d83064d3c977ddc9efdfc7c6242149eb19cc108",
    "Zashiki": "fe04671e6e39107000fe803c1e097313333331615b2fbd56d4de385084239cff9c6308",
    "Jinkougyou": "f731b6100e78b800067080013f8f9e8e8f07051d9787efad2dbd3de639dee318c21080",
    "Hououka": "c9877f1f610af80003f40018fff9c969939986dfcb4f66a35ddd5c60d6f7ffdcb42318",
    "Shiro Mujou": "fc13ebec7c24e62202c000f81ecfce0e8f2daceeafdf7fb7fffeff7ae7394800000000",
    "Kingyo": "f71f7767340600011cff006effb9eac5c30735a234e7c58ed54f4ff7bde1d39500e108",
    "Hakuzosu": "f0f4302190053ffa047c80cfdfff8e8f8d0f0705a6a2ce54f46d3ce737bc4118c61080",
    "Aoandon": "8cbfa8c39c28400e70fa00bd9f0e4f4e070f1f9b0bbfbf566cee6cc630842100000000",
    "Omoikane": "e3b4b3406c18101660fc06203e0f0f8d4f8f4ae85af6f5e3b7be7c6004210a04000000",
    "Taira no": "f1b07718120010fc1ff08030171f8f8f4b1b39b9bdafefefebe5cffffffffffffff798",
    "Odokuro": "e0fa3f5056100c4800ff80331fff555c9da119953e126336515d3e7286f3dac7384600",
    "Blazing": "d87eb3e40e28786c63e0003f5f4cf67a2b3b199b93cfef9b95a50fee7bfd6b18e7db08",
}
_REFERENCES = {name: int(bits, 16) for name, bits in _SIGNATURES.items()}


def _match(bits):
    first, second = sorted(((ref ^ bits).bit_count(), name)
                           for name, ref in _REFERENCES.items())[:2]
    if first[0] <= 39 and second[0] - first[0] >= 20:
        return first[1], round(1 - first[0] / 277, 3)
    return None


def read_bench(frame):
    """Read the centered reserve row on an already verified 16:9 board."""
    import cv2
    import numpy as np

    h, w = frame.shape[:2]
    strip = frame[round(831*h/1080):round(1039*h/1080)]
    # Each additional card shifts the whole row by half a card pitch.
    centers = [986 + j * 75.5 for j in range(-8, 9)]
    tiles = np.stack([
        cv2.resize(strip[:, round((x-63)*w/1920):round((x+63)*w/1920)],
                   (9, 13), interpolation=cv2.INTER_AREA)
        for x in centers
    ])
    gray = tiles.mean(axis=-1)
    # Compare neighbouring intensities and sample red/blue contrast.
    bits = np.concatenate([
        (gray[:, 1:] > gray[:, :-1]).reshape(len(tiles), -1),
        (gray[:, :, 1:] > gray[:, :, :-1]).reshape(len(tiles), -1),
        (tiles[:, :, ::2, 2].astype(np.int16) - tiles[:, :, ::2, 0] > 12).reshape(len(tiles), -1)
    ], axis=1)
    hits = []
    for i, signature in enumerate(np.packbits(bits, axis=1)):
        match = _match(int.from_bytes(signature.tobytes(), 'big'))
        if match:
            hits.append((i, match))
    # Mixed grids occur during shifts. Wait for the animation to finish.
    if len({i % 2 for i, _ in hits}) > 1:
        return []
    return [{"text": name, "score": score, "hud": "bench",
             "x": round(centers[i]/1920, 4), "y": round(935/1080, 4),
             "w": round(126/1920, 4), "h": round(208/1080, 4)}
            for i, (name, score) in hits]
