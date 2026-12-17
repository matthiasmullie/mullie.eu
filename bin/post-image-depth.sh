#!/usr/bin/env bash
# Gives a flat post image (shapes on a white background) more depth:
# a subtle backdrop gradient, a two-layer soft shadow under the shapes and a subtle sheen on them.
#
# Usage: bin/post-image-depth.sh [--keep-holes] input.png output.jpg
#
# By default, all white areas get the backdrop and the shadows. White areas that shapes enclose
# (e.g. text in a shape, the inside of a letter) get only a light shadow.
# --keep-holes keeps enclosed white areas (labels, letters, logos) as they are in the input.
#
# Requires ImageMagick 7.
set -euo pipefail

keep_holes=false
if [[ ${1:-} == --keep-holes ]]; then
	keep_holes=true
	shift
fi
if [[ $# -ne 2 ]]; then
	echo "Usage: $0 [--keep-holes] input.png output.jpg" >&2
	exit 1
fi
input=$1 output=$2

work_dir=$(mktemp -d "${TMPDIR:-/tmp}/post-image-depth.XXXXXX")
trap 'rm -rf "$work_dir"' EXIT

read -r width height < <(magick identify -format '%w %h\n' "$input")
# Scales a fraction of the image height to pixels, so the effect is the same at all sizes.
scale() { awk -v h="$height" -v f="$1" 'BEGIN { printf "%.1f", h * f }'; }

magick "$input" -alpha off -colorspace sRGB -type TrueColor "$work_dir/input.png"

# Shape mask: all pixels that are not white. Anti-aliased edges keep their partial values.
magick "$work_dir/input.png" -separate -evaluate-sequence min -negate -level 0,45% "$work_dir/shapes.png"

# Find the white areas that the edges of the image cannot reach: these are enclosed by shapes.
magick "$work_dir/shapes.png" -threshold 15% -bordercolor black -border 1 -type TrueColor \
	-fill red -draw 'color 0,0 floodfill' -shave 1 -fill white +opaque red -fill black -opaque red \
	-colorspace gray -morphology erode disk:1 "$work_dir/filled.png"
magick "$work_dir/filled.png" "$work_dir/shapes.png" -compose minus-src -composite "$work_dir/holes.png"
magick "$work_dir/holes.png" -blur 0x0.6 "$work_dir/holes.png"
if $keep_holes; then
	# Enclosed white areas belong to the shapes.
	magick "$work_dir/shapes.png" "$work_dir/holes.png" -compose lighten -composite "$work_dir/mask.png"
	magick "$work_dir/input.png" "$work_dir/holes.png" -compose copy-opacity -composite "$work_dir/holes-fill.png"
else
	# Enclosed white areas belong to the backdrop.
	cp "$work_dir/shapes.png" "$work_dir/mask.png"
	magick -size "${width}x${height}" xc:none "$work_dir/holes-fill.png"
fi

# Neutral backdrop, lighter at the top centre.
magick -size "${width}x${height}" -define gradient:center="$((width / 2)),$((height / 4))" \
	-define gradient:extent=farthest radial-gradient:'#ffffff'-'#eeeeee' "$work_dir/backdrop.png"

# Shadow layers: white is no shadow, darker is more shadow.
# The shift repeats the top row, so shapes that touch the top edge also cast a shadow there.
make_shadow() { # blur, offset, opacity, name
	magick "$work_dir/mask.png" -blur "0x$1" -virtual-pixel edge -define distort:viewport="${width}x${height}+0+0" \
		-distort SRT "0,0 1 0 0,$2" -evaluate multiply "$3" -negate "$work_dir/$4.png"
}
make_shadow "$(scale 0.008)" "$(scale 0.006)" 0.28 shadow-contact
make_shadow "$(scale 0.05)" "$(scale 0.035)" 0.22 shadow-ambient
# Enclosed white areas get lighter shadows: full shadows make small areas (e.g. text in a shape) too dark.
make_shadow "$(scale 0.008)" "$(scale 0.006)" 0.16 shadow-hole-contact
make_shadow "$(scale 0.05)" "$(scale 0.035)" 0.11 shadow-hole-ambient
magick "$work_dir/shadow-hole-contact.png" "$work_dir/shadow-hole-ambient.png" -compose multiply -composite \
	"$work_dir/holes.png" -compose copy-opacity -composite "$work_dir/shadow-hole.png"
# Remove the shadow from the shapes themselves.
magick "$work_dir/shadow-contact.png" "$work_dir/shadow-ambient.png" -compose multiply -composite \
	"$work_dir/shadow-hole.png" -compose over -composite \
	"$work_dir/mask.png" -compose lighten -composite "$work_dir/shadow.png"

# Sheen: makes the top of the shapes a little lighter and the bottom a little darker.
magick -size "${width}x${height}" gradient:'gray(60%)'-'gray(45%)' \
	"$work_dir/mask.png" -compose copy-opacity -composite "$work_dir/sheen.png"

magick "$work_dir/backdrop.png" -colorspace sRGB "$work_dir/shadow.png" -compose multiply -composite \
	"$work_dir/input.png" -compose multiply -composite \
	"$work_dir/holes-fill.png" -compose over -composite \
	"$work_dir/sheen.png" -compose soft-light -composite \
	-strip -depth 8 -quality 85 -sampling-factor 4:4:4 "$output"
