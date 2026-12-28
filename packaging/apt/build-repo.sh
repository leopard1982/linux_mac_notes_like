#!/bin/sh
# Builds a signed APT repository into ./apt-repo from every .deb found in $1 (default: dist).
# Needs: apt-utils (apt-ftparchive), gnupg, and a secret key whose id is in $GPG_KEY_ID.
# The public key is exported to apt-repo/notes-for-linux.gpg for users.
set -eu
cd "$(dirname "$0")/../.."
SRC=${1:-dist}
OUT=apt-repo
SUITE=stable
: "${GPG_KEY_ID:?set GPG_KEY_ID to the signing key id}"

rm -rf "$OUT"
mkdir -p "$OUT/pool/main" "$OUT/dists/$SUITE/main/binary-amd64" "$OUT/dists/$SUITE/main/binary-arm64"
cp "$SRC"/*.deb "$OUT/pool/main/"

(cd "$OUT"
 for a in amd64 arm64; do
   apt-ftparchive --arch "$a" packages pool > "dists/$SUITE/main/binary-$a/Packages"
   gzip -9kf "dists/$SUITE/main/binary-$a/Packages"
 done
 apt-ftparchive \
   -o APT::FTPArchive::Release::Origin="Notes For Linux" \
   -o APT::FTPArchive::Release::Label="Notes For Linux" \
   -o APT::FTPArchive::Release::Suite="$SUITE" \
   -o APT::FTPArchive::Release::Codename="$SUITE" \
   -o APT::FTPArchive::Release::Architectures="amd64 arm64" \
   -o APT::FTPArchive::Release::Components="main" \
   release "dists/$SUITE" > "dists/$SUITE/Release"
 gpg --batch --yes --default-key "$GPG_KEY_ID" --clearsign -o "dists/$SUITE/InRelease" "dists/$SUITE/Release"
 gpg --batch --yes --default-key "$GPG_KEY_ID" -abs -o "dists/$SUITE/Release.gpg" "dists/$SUITE/Release"
 gpg --batch --yes --export "$GPG_KEY_ID" > notes-for-linux.gpg
)
cat > "$OUT/index.html" <<'HTML'
<!doctype html><meta charset="utf-8"><title>Notes For Linux - APT repository</title>
<h1>Notes For Linux</h1>
<pre>
sudo install -d -m 0755 /etc/apt/keyrings
sudo curl -fsSL URL/notes-for-linux.gpg -o /etc/apt/keyrings/notes-for-linux.gpg
echo "deb [signed-by=/etc/apt/keyrings/notes-for-linux.gpg] URL stable main" | sudo tee /etc/apt/sources.list.d/notes-for-linux.list
sudo apt update &amp;&amp; sudo apt install notes-for-linux
</pre>
HTML
[ -z "${REPO_URL:-}" ] || sed -i "s|URL|$REPO_URL|g" "$OUT/index.html"
echo "Repository ready in $OUT"
