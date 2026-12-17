mullie.eu, powered by Jekyll

## Post images

Cover images are flat PNGs (shapes on a white background, 3:1) that get a depth treatment before use:

```sh
bin/post-image-depth.sh public/posts/name.png public/posts/name.jpg
```

Add `--keep-holes` to keep white areas enclosed by shapes (e.g. a letter in an envelope) as they are.
Requires ImageMagick 7.
