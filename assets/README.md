# Media assets

The main `README.md` references **`assets/demo.gif`** — the animated walkthrough shown near the top.

A lightweight placeholder (`demo.gif`) ships with the repo so the README never renders a broken image. Replace it with a real recording whenever you're ready.

## Recommended capture recipe

A good walkthrough tells the "content lives in the cloud" story in one loop:

1. Start on the storefront (`/`) — scroll the hero, product carousel and reviews.
2. Jump into the admin (`/admin`) and edit a piece of content (brand name, hero copy or a price).
3. Return to the storefront and show the change rendered live.

## Export tips

- Keep it **≤ 820px wide** so it matches the README layout and stays crisp on retina.
- Aim for **20–35 seconds** and **< 8 MB** — GitHub is happier and the page loads fast.
- Record at 15–24 fps; UI walkthroughs don't need 60.
- Tools that work well: [Kap](https://getkap.co), [LICEcap](https://www.cockos.com/licecap/), or `ffmpeg` from a screen recording:

  ```sh
  ffmpeg -i walkthrough.mov -vf "fps=20,scale=820:-1:flags=lanczos" -loop 0 demo.gif
  ```

Drop the finished file in as `assets/demo.gif` (same name) and the README picks it up automatically.
