import base64, re, pathlib, json
D = pathlib.Path(__file__).parent
b64 = lambda f: base64.b64encode((D/'fonts'/f).read_bytes()).decode()
icons = {}
for f in (D/'icons').glob('*.svg'):
    icons[f.stem] = ' '.join(re.findall(r'<path d="([^"]+)"', f.read_text()))
SK = [  # id, name, description, source, default on
 ('atlas-video','Atlas Video','Required before render_video: code contract and motion craft for on-phone MP4 videos.','Atlas',True),
 ('hyperframes-motion','HyperFrames Motion','Pro motion craft from HeyGen HyperFrames: eases, springs, stagger, titles, cuts, vertical and launch films.','github.com/heygen-com/hyperframes',True),
 ('remotion-principles','Remotion Principles','Frame-based animation (interpolate, spring, sequences) for data, explainer and product videos.','Adapted from remotion.dev',True),
 ('atlas-website','Atlas Website','How to build websites and web apps with build_website: structure, quality bar, workflow.','Atlas',True),
 ('taste-skill','Taste Skill','Anti-slop frontend design: art direction, real photos, one system, premium company websites.','github.com/Leonxlnx/taste-skill',True),
 ('ui-ux-pro-max','UI UX Pro Max','UI/UX design intelligence: styles, palettes, font pairings, UX rules, accessibility, responsive layout.','github.com/nextlevelbuilder/ui-ux-pro-max-skill',True),
 ('frontend-design','Frontend Design','Anthropic’s skill for distinctive, production-grade interfaces that avoid generic AI aesthetics.','github.com/anthropics/skills',True),
 ('atlas-deck','Atlas Deck','Required before make_presentation: slide spec and rules for professional PowerPoint decks.','Atlas',True),
 ('premium-minimal','Premium Minimal Design','Premium minimal visual methodology for posts, decks, posters, thumbnails and banners.','github.com/viratk-dev/virat-design',True),
 ('web-research','Web Research','How to research properly with web_search and fetch_url, cross-check and cite.','Atlas',True),
]
skills = []
for sid, name, desc, src, on in SK:
    body = (D/'skills/builtin'/f'{sid}.md').read_text()
    body = re.sub(r'^(> Atlas note:[^\n]*\n\n)?---\n[\s\S]*?\n---\n', lambda m: m.group(1) or '', body, count=1).strip()
    skills.append(dict(id=sid, name=name, desc=desc, source=src, on=on, builtin=True, body=body))
legal = {k: (D/'legal'/f'{k}.md').read_text() for k in ('privacy','terms')}
cfg = json.loads((D/'config.json').read_text())
css = (D/'src/app.css').read_text()
js = '\n'.join((D/'src'/f).read_text() for f in ['app.js','tools.js','video.js','artifacts.js','ui.js','auth.js','chatgpt.js','connectors.js','features.js','boot.js'])
fonts = f"""@font-face{{font-family:'Jakarta';font-weight:400 800;font-style:normal;src:url(data:font/woff2;base64,{b64('jakarta.woff2')}) format('woff2')}}
@font-face{{font-family:'SpaceMono';font-weight:400;src:url(data:font/woff2;base64,{b64('mono400.woff2')}) format('woff2')}}"""
data = f"window.ATLAS_ICONS={json.dumps(icons)};window.ATLAS_SKILLS={json.dumps(skills)};window.ATLAS_LEGAL={json.dumps(legal)};window.ATLAS_CFG={json.dumps(cfg)};"
libs = (D/'lib/mp4-muxer.js').read_text() + '\n' + (D/'lib/pptxgen.js').read_text()
html = f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#FFFFFF"><title>Atlas</title><style>{fonts}
{css}</style></head><body><div id="app"></div><div class="toast" id="toast"></div>
<script>{data.replace("</","<\\/")}</script><script>{libs.replace('</script','<\\/script').replace('<!--','<\\!--')}</script><script>(function(){{'use strict';
{js.replace('</script','<\\/script').replace('<!--','<\\!--')}
}})();</script></body></html>"""
(D/'dist').mkdir(exist_ok=True); (D/'dist/index.html').write_text(html)
(D/'dist/app.bundle.js').write_text("(function(){'use strict';\n" + js + "\n})();")
print(len(html))
