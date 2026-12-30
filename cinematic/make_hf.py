#!/usr/bin/env python3
"""Generate a HyperFrames project (titles, chapter cards, end card) over a
graded footage bed. Usage: make_hf.py titles.json BED.mp4 OUTDIR

titles.json:
  kicker, names: [[text, px, font]], date, session, duration (s),
  title: [start, dur], chapters: [{t, num, label}], end: [start],
  end_names: [[text, px, font]], end_line
"""
import html, json, shutil, sys
from pathlib import Path

HF = Path("/home/user/hf/node_modules")
W, H = 1080, 1920
GOLD = "#e8cc8f"


def esc(s):
    return html.escape(s, quote=True)


def name_lines(lines, prefix):
    out = []
    for i, (text, px, font) in enumerate(lines):
        fam = {"script": "'Great Vibes'", "serif": "'Cormorant Garamond'"}[font]
        style = "italic" if font == "serif" else "normal"
        out.append(f'<div class="nm {prefix}-ln" id="{prefix}-ln{i}" style="font-family:{fam};'
                   f'font-style:{style};font-size:{px}px">{esc(text)}</div>')
    return "\n          ".join(out)


def build(cfg, bed, outdir):
    out = Path(outdir)
    (out / "assets" / "fonts").mkdir(parents=True, exist_ok=True)
    shutil.copy(bed, out / "assets" / "bed.mp4")
    shutil.copy(HF / "gsap/dist/gsap.min.js", out / "assets" / "gsap.min.js")
    fonts = {
        "Great Vibes": ("great-vibes/files/great-vibes-latin-400-normal.woff2", 400, "normal"),
        "Cormorant Garamond": ("cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2", 600, "normal"),
        "Cormorant Garamond i": ("cormorant-garamond/files/cormorant-garamond-latin-500-italic.woff2", 500, "italic"),
        "Montserrat": ("montserrat/files/montserrat-latin-500-normal.woff2", 500, "normal"),
    }
    faces = []
    for fam, (p, wgt, sty) in fonts.items():
        fn = Path(p).name
        shutil.copy(HF / "@fontsource" / p, out / "assets" / "fonts" / fn)
        faces.append(f"@font-face{{font-family:'{fam.replace(' i', '')}';src:url('assets/fonts/{fn}') format('woff2');"
                     f"font-weight:{wgt};font-style:{sty};}}")
    D = cfg["duration"]
    t0, td = cfg["title"]
    e0 = cfg["end"][0]
    ed = D - e0
    chapters = cfg.get("chapters", [])

    chap_html, chap_js = [], []
    for k, c in enumerate(chapters):
        cid = f"ch{k}"
        chap_html.append(f'''
      <div id="{cid}" class="clip chapter" data-start="{c["t"]}" data-duration="3.4" data-track-index="2">
        <div class="ch-inner" id="{cid}-in">
          <div class="ch-num" id="{cid}-num">{esc(c["num"])}</div>
          <div class="ch-rule" id="{cid}-rule"></div>
          <div class="ch-label" id="{cid}-label">{esc(c["label"])}</div>
        </div>
      </div>''')
        t = c["t"]
        chap_js.append(f'''
      tl.fromTo("#{cid}-in", {{opacity:0, x:-40}}, {{opacity:1, x:0, duration:0.7, ease:"power3.out"}}, {t + 0.05});
      tl.fromTo("#{cid}-rule", {{scaleX:0}}, {{scaleX:1, duration:0.8, ease:"power2.inOut"}}, {t + 0.2});
      tl.fromTo("#{cid}-label", {{opacity:0, x:-24}}, {{opacity:1, x:0, duration:1.2, ease:"power2.out"}}, {t + 0.3});
      tl.to("#{cid}-in", {{opacity:0, x:20, duration:0.5, ease:"power2.in"}}, {t + 2.8});''')

    wmc = cfg.get("watermark", {})
    WM_W = wmc.get("width", 150)
    if wmc.get("logo"):
        ext = Path(wmc["logo"]).suffix
        shutil.copy(Path(__file__).resolve().parent / wmc["logo"], out / "assets" / f"logo{ext}")
        watermark = f'<div id="wm" data-layout-ignore><img id="wm-img" src="assets/logo{ext}" alt="Gita Gangsa" /></div>'
    else:
        watermark = f'<div id="wm" data-layout-ignore><div class="wm-text">{esc(wmc.get("text", "GITA GANGSA"))}</div></div>'
    n_title = len(cfg["names"])
    n_end = len(cfg["end_names"])
    doc = f'''<!doctype html>
<html lang="ms">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={W}, height={H}" />
    <script src="assets/gsap.min.js"></script>
    <style>
      {"".join(faces)}
      * {{ margin:0; padding:0; box-sizing:border-box; }}
      html, body {{ width:{W}px; height:{H}px; overflow:hidden; background:#000; }}
      #root {{ position:relative; width:100%; height:100%; overflow:hidden; }}
      #bed {{ position:absolute; left:0; top:0; width:{W}px; height:{H}px; object-fit:cover; z-index:1; }}
      .bar {{ position:absolute; left:0; width:{W}px; height:170px; background:#000; z-index:20; }}
      #bar-top {{ top:0; transform-origin:50% 0%; }}
      #bar-bot {{ bottom:0; transform-origin:50% 100%; }}
      .block {{ position:absolute; inset:0; z-index:10; display:flex; flex-direction:column;
               align-items:center; justify-content:center; text-align:center; color:#fff; padding-bottom:440px; }}
      .shade {{ position:absolute; inset:0; opacity:0;
               background:radial-gradient(ellipse 85% 34% at 50% 39%, rgba(0,0,0,0.72), rgba(0,0,0,0.0) 100%); }}
      .stack {{ position:relative; display:flex; flex-direction:column; align-items:center; }}
      .kicker {{ font-family:'Montserrat'; font-weight:500; font-size:30px; letter-spacing:0.5em;
                color:{GOLD}; padding-left:0.5em; margin-bottom:30px; }}
      .nm {{ color:#fbf3e2; line-height:1.08; text-shadow:0 4px 24px rgba(0,0,0,0.55); white-space:nowrap; word-spacing:0.22em; }}
      .rule {{ width:380px; height:2px; margin:34px 0 28px;
              background:linear-gradient(90deg, rgba(232,204,143,0), {GOLD}, rgba(232,204,143,0)); }}
      .date {{ font-family:'Cormorant Garamond'; font-weight:600; font-size:42px; letter-spacing:0.24em;
              color:{GOLD}; padding-left:0.24em; }}
      .session {{ font-family:'Montserrat'; font-weight:500; font-size:28px; letter-spacing:0.3em;
                 color:rgba(255,255,255,0.86); padding-left:0.3em; margin-top:22px; }}
      .chapter {{ position:absolute; left:0; top:0; width:{W}px; height:{H}px; z-index:12; }}
      .ch-inner {{ position:absolute; left:130px; top:1030px; display:flex; flex-direction:column; align-items:flex-start; }}
      .ch-num {{ font-family:'Cormorant Garamond'; font-style:italic; font-weight:500; font-size:64px; color:{GOLD};
                text-shadow:0 2px 16px rgba(0,0,0,0.7); line-height:1; }}
      .ch-rule {{ width:120px; height:2px; background:{GOLD}; margin:14px 0 16px; transform-origin:0% 50%; }}
      .ch-label {{ font-family:'Montserrat'; font-weight:500; font-size:30px; letter-spacing:0.38em; color:#fff;
                  text-shadow:0 2px 14px rgba(0,0,0,0.8); white-space:nowrap; }}
      #wm {{ position:absolute; right:52px; top:52px; z-index:30; opacity:0.8; }}
      #wm img {{ width:{WM_W}px; height:auto; display:block; filter:drop-shadow(0 1px 6px rgba(0,0,0,0.55)); }}
      #wm .wm-text {{ font-family:'Cormorant Garamond'; font-weight:600; font-size:26px; letter-spacing:0.32em;
                     color:#fff; text-shadow:0 1px 8px rgba(0,0,0,0.6); }}
      #end-dim {{ position:absolute; inset:0; background:#000; opacity:0; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{D}" data-width="{W}" data-height="{H}">
      <video id="bed" class="clip" data-start="0" data-duration="{D}" data-track-index="0"
             src="assets/bed.mp4" data-has-audio="true" playsinline></video>

      <div id="title" class="clip block" data-start="{t0}" data-duration="{td}" data-track-index="1">
        <div class="shade" id="title-shade"></div>
        <div class="stack" id="title-stack">
          <div class="kicker" id="title-kicker">{esc(cfg["kicker"])}</div>
          {name_lines(cfg["names"], "title")}
          <div class="rule" id="title-rule"></div>
          <div class="date" id="title-date">{esc(cfg["date"])}</div>
          {f'<div class="session" id="title-session">{esc(cfg["session"])}</div>' if cfg.get("session") else ""}
        </div>
      </div>
      {"".join(chap_html)}

      <div id="endcard" class="clip block" data-start="{e0}" data-duration="{ed}" data-track-index="1">
        <div id="end-dim"></div>
        <div class="stack" id="end-stack">
          {name_lines(cfg["end_names"], "end")}
          <div class="rule" id="end-rule"></div>
          {f'<div class="session" id="end-line">{esc(cfg["end_line"])}</div>' if cfg.get("end_line") else ""}
          <div class="date" id="end-date" style="margin-top:26px">{esc(cfg["date"])}</div>
        </div>
      </div>

      <div id="bar-top" class="bar"></div>
      {watermark}
      <div id="bar-bot" class="bar"></div>
    </div>
    <script>
      const tl = gsap.timeline({{ paused: true }});
      // letterbox: in for the opening title, out, back in for the end card
      tl.fromTo(["#bar-top", "#bar-bot"], {{scaleY:1}}, {{scaleY:0, duration:1.6, ease:"power2.inOut"}}, {t0 + td - 1.2});
      tl.to(["#bar-top", "#bar-bot"], {{scaleY:1, duration:1.4, ease:"power2.inOut"}}, {e0});

      // opening title
      tl.fromTo("#title-shade", {{opacity:0}}, {{opacity:1, duration:1.0}}, {t0});
      tl.fromTo("#title-kicker", {{opacity:0, scale:0.92}}, {{opacity:1, scale:1, duration:1.6, ease:"power2.out"}}, {t0 + 0.2});
      tl.fromTo(".title-ln", {{opacity:0, y:36, filter:"blur(10px)"}}, {{opacity:1, y:0, filter:"blur(0px)", duration:1.3, ease:"power3.out", stagger:0.32}}, {t0 + 0.6});
      tl.fromTo("#title-rule", {{scaleX:0}}, {{scaleX:1, duration:1.1, ease:"power2.inOut"}}, {t0 + 0.9 + 0.32 * n_title});
      tl.fromTo("#title-date", {{opacity:0, y:14}}, {{opacity:1, y:0, duration:0.9, ease:"power2.out"}}, {t0 + 1.2 + 0.32 * n_title});
      {f'tl.fromTo("#title-session", {{opacity:0}}, {{opacity:1, duration:0.9}}, {t0 + 1.5 + 0.32 * n_title});' if cfg.get("session") else ""}
      tl.fromTo("#title-stack", {{scale:1}}, {{scale:1.04, duration:{td}, ease:"none"}}, {t0});
      tl.to(["#title-stack", "#title-shade"], {{opacity:0, filter:"blur(8px)", duration:0.9, ease:"power2.in"}}, {t0 + td - 1.0});
      {"".join(chap_js)}

      // end card
      tl.fromTo("#end-dim", {{opacity:0}}, {{opacity:0.68, duration:1.6, ease:"power1.inOut"}}, {e0});
      tl.fromTo(".end-ln", {{opacity:0, y:30, filter:"blur(10px)"}}, {{opacity:1, y:0, filter:"blur(0px)", duration:1.3, ease:"power3.out", stagger:0.25}}, {e0 + 0.6});
      tl.fromTo("#end-rule", {{scaleX:0}}, {{scaleX:1, duration:1.0, ease:"power2.inOut"}}, {e0 + 0.7 + 0.25 * n_end});
      {f'tl.fromTo("#end-line", {{opacity:0}}, {{opacity:1, duration:1.0}}, {e0 + 0.9 + 0.25 * n_end});' if cfg.get("end_line") else ""}
      tl.fromTo("#end-date", {{opacity:0}}, {{opacity:1, duration:1.0}}, {e0 + 1.1 + 0.25 * n_end});
      tl.to("#end-dim", {{opacity:1, duration:0.8, ease:"power1.in"}}, {D - 0.8});
      tl.to("#end-stack", {{opacity:0, duration:0.5}}, {D - 0.6});
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
'''
    (out / "index.html").write_text(doc)
    (out / "hyperframes.json").write_text(json.dumps({
        "$schema": "https://hyperframes.heygen.com/schema/hyperframes.json",
        "paths": {"blocks": "compositions", "components": "compositions/components", "assets": "assets"},
        "media": {"autoProxy": True}, "authoringSkill": "hyperframes"}, indent=2))
    print("wrote", out / "index.html")


if __name__ == "__main__":
    build(json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3])
