"""Render the existing Figma-derived HTML as self-contained, recoloured SVGs.

No raster editing, source-document mutation, content changes, or geometry changes.
Run from the project root. Original screenshots remain available for other pages.
"""
from pathlib import Path
from html.parser import HTMLParser
import base64
import colorsys
import json
import mimetypes
import re
import struct
import xml.etree.ElementTree as ET

# Prefer the current Light v2 export after a source refresh. Retain the original
# converter below for projects that have not received the newer source assets.
if __name__ == '__main__':
    latest = Path.cwd() / 'assets/content-hub-ui/figma-refresh/refresh-previews.py'
    if latest.exists():
        import runpy
        runpy.run_path(str(latest), run_name='__main__')
        raise SystemExit(0)

ROOT = Path.cwd()
OUT = ROOT / 'assets/content-hub-ui/blue-theme'
SOURCE = ROOT / 'mv7yxuu4-office-os-content-hub-microsite.html'
source = SOURCE.read_text()
screens, _ = json.JSONDecoder().raw_decode(source.split('window.ContentHubScreens=', 1)[1])
styles = re.findall(r'<style[^>]*>([\s\S]*?)</style>', source)
source_css = styles[2]
mapping = {
    'campaign-overview': 'campaigns', 'campaign-workspace': 'workspace',
    'command-center': 'hero', 'document-editor': 'docs',
    'calendar-month': 'calendar-month', 'content-board': 'board',
    'review-inbox': 'reviews', 'analytics': 'analytics',
}
GSC = ROOT.parent / '9c50b4f8-7558-4442-859d-dad7096ab239'
cache = GSC / '.hyperframes-cache/content-hub-film-v7'
# Numeric XML entities (e.g. &#194;) are text, never colour literals.
HEX = re.compile(r'(?<!&)#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b')

def theme_colour(value):
    v = value.lower()
    if len(v) == 4:
        v = '#' + ''.join(c * 2 for c in v[1:])
    rgb = [int(v[i:i+2], 16) / 255 for i in (1, 3, 5)]
    h, light, sat = colorsys.rgb_to_hls(*rgb)
    if min(rgb) > .985:
        return '#FFFFFF'
    if light > .88:
        return '#F5F5F7'
    if light > .77:
        return '#DEDEE3'
    if sat > .12 and 90 <= h * 360 <= 245:
        return '#0171E3' if light < .64 else '#86B9EC'
    if light < .28 and sat < .32:
        return '#1D1D1F'
    return '#86868B' if light > .49 else '#6E6E73'

colours = sorted(set(HEX.findall(''.join(styles[2:8]))))
colour_map = {c.lower(): theme_colour(c) for c in colours}

def recolour(css):
    return HEX.sub(lambda m: theme_colour(m.group()), css)

def recolour_svg(raw):
    """Theme paint attributes only; preserve XML entities, IDs and references."""
    tree = ET.fromstring(raw)
    paint = {'fill', 'stroke', 'color', 'stop-color', 'flood-color', 'lighting-color'}
    for node in tree.iter():
        for key, value in list(node.attrib.items()):
            if key in paint and HEX.fullmatch(value):
                node.set(key, theme_colour(value))
            elif key == 'style':
                node.set(key, recolour(value))
        if node.tag == '{http://www.w3.org/2000/svg}style' and node.text:
            node.text = recolour(node.text)
    return ET.tostring(tree, encoding='utf-8')

def asset(path):
    p = ROOT / path
    if p.exists():
        return p
    for candidate in [GSC / 'office-os' / path, GSC / path, cache / path]:
        if candidate.exists():
            return candidate
    raise FileNotFoundError(path)

asset_cache = {}
def data_asset(path):
    if path in asset_cache:
        return asset_cache[path]
    p = asset(path)
    raw = p.read_bytes()
    if p.suffix == '.svg':
        raw = recolour_svg(raw)
    uri = 'data:' + (mimetypes.guess_type(p.name)[0] or 'application/octet-stream') + ';base64,' + base64.b64encode(raw).decode()
    asset_cache[path] = uri
    return uri

fonts = []
for family, p, weight in [
    ('Inter', cache / 'assets/content-hub-ui/source/inter-400-700-latin.woff2', '100 900'),
    ('Cormorant Garamond', cache / 'assets/content-hub-ui/source/cormorant-garamond-600-latin.woff2', '600'),
    ('JetBrains Mono', cache / 'assets/fonts/jetbrains-mono-nodot-var.woff2', '100 900'),
]:
    if not p.exists():
        raise FileNotFoundError(p)
    fonts.append('@font-face{font-family:"' + family + '";src:url(data:font/woff2;base64,' + base64.b64encode(p.read_bytes()).decode() + ') format("woff2");font-weight:' + weight + ';font-style:normal}')

variables = dict(re.findall(r'(--fui-color-[0-9a-f]+):\s*(#[0-9a-f]+)', ''.join(styles[2:8])))
theme_tokens = {key: theme_colour(value) for key, value in variables.items()}
theme_tokens.update({
    '--gsc-brand-primary': '#0171E3', '--gsc-surface-content-hub-canvas': '#F5F5F7',
    '--surface\\/canvas': '#F5F5F7', '--surface\\/1': '#FFFFFF',
    '--surface\\/card': '#FFFFFF', '--border\\/default': '#DEDEE3',
    '--border\\/strong': '#DEDEE3', '--text\\/primary': '#1D1D1F',
    '--text\\/secondary': '#6E6E73',
})
theme = ':root,.fui-root{' + ''.join(f'{k}:{v};' for k, v in theme_tokens.items()) + '}'
OUT.joinpath('theme.css').write_text('/* Scoped to this page’s embedded Figma UI. */\n' + theme + '\n')

SVG = 'http://www.w3.org/2000/svg'
XHTML = 'http://www.w3.org/1999/xhtml'
ET.register_namespace('', SVG)
ET.register_namespace('html', XHTML)
VOID = {'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}

class SourceHTML(HTMLParser):
    def __init__(self, parent):
        super().__init__(convert_charrefs=True)
        self.stack = [parent]
    def handle_starttag(self, tag, attrs):
        values = {k: v if v is not None else '' for k, v in attrs}
        if 'style' in values:
            values['style'] = recolour(values['style'])
        if tag == 'img' and values.get('src'):
            values['src'] = data_asset(values['src'])
            values.pop('loading', None)
        if tag == 'input':
            values['readonly'] = ''
        node = ET.SubElement(self.stack[-1], '{'+XHTML+'}'+tag, values)
        if tag not in VOID:
            self.stack.append(node)
    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)
    def handle_endtag(self, tag):
        for i in range(len(self.stack)-1, 0, -1):
            if self.stack[i].tag == '{'+XHTML+'}'+tag:
                del self.stack[i:]
                break
    def handle_data(self, value):
        parent = self.stack[-1]
        if len(parent):
            parent[-1].tail = (parent[-1].tail or '') + value
        else:
            parent.text = (parent.text or '') + value

# Use precisely the full-workspace grid that produced the original captures.
geometry = '\n'.join(rule.group() for rule in re.finditer(r'[^{}]+\{[^{}]*\}', styles[4]) if rule.group().lstrip().startswith('.fui-full'))
reset = '*{box-sizing:border-box}p,h1,h2,h3,h4,h5,figure{margin:0}button,input,textarea{font:inherit}svg{display:block}'
reset += '.render-root{width:100%;height:100%;overflow:hidden;background:#F5F5F7;color:#1D1D1F;font:14px/1.4 Inter,sans-serif;-webkit-font-smoothing:antialiased}'
reset += '.fui-root{background:#F5F5F7!important}.fui-root *{animation:none!important;transition:none!important}'

def prepare_analytics(svg):
    """Animate original chart fills, never a second coordinate-based overlay."""
    parents = {child: parent for parent in svg.iter() for child in parent}
    panels = ['Throughput', 'Bottlenecks', 'Workstream comparison',
              'Pipeline funnel', 'Content-type distribution']
    counts = {}
    for heading in list(svg.iter()):
        if heading.text not in panels:
            continue
        title = heading.text
        panel = parents[heading]
        rectangles = [node for node in panel if node.get('data-name') == 'Rectangle']
        # Horizontal charts alternate a neutral track and its foreground fill.
        fills = rectangles if title == 'Throughput' else rectangles[1::2]
        counts[title] = len(fills)
        for index, node in enumerate(fills):
            axis = 'y' if title == 'Throughput' else 'x'
            node.set('data-chart-axis', axis)
            delay = panels.index(title) * 90 + index * 55
            declarations = ['transform-origin:' + ('center bottom' if axis == 'y' else 'left center'),
                            '--chart-delay:' + str(delay) + 'ms']
            if axis == 'y':
                # These source bars used rgba green, missed by hex-only theming.
                declarations.append('background:#0171E3')
            node.set('style', ';'.join(declarations))
    assert counts == {name: 8 if name == 'Throughput' else 4 for name in panels}, counts
    style = next(node for node in svg.iter() if node.tag == '{'+XHTML+'}style')
    style.text += '''
/* Source chart animation: tracks, labels and dashboard shell remain static. */
svg[data-chart-play="true"] .fui-root [data-chart-axis="y"] {
  animation:analytics-source-y 700ms cubic-bezier(.22,.7,.18,1) var(--chart-delay) both !important;
}
svg[data-chart-play="true"] .fui-root [data-chart-axis="x"] {
  animation:analytics-source-x 650ms cubic-bezier(.22,.7,.18,1) var(--chart-delay) both !important;
}
@keyframes analytics-source-y { from { transform:scaleY(0) } to { transform:scaleY(1) } }
@keyframes analytics-source-x { from { transform:scaleX(0) } to { transform:scaleX(1) } }
@media (prefers-reduced-motion:reduce) {
  svg[data-chart-play] .fui-root [data-chart-axis] { animation:none !important; transform:none !important; }
}
'''

results = []
for name, key in mapping.items():
    html = screens[key]['html']
    classes = set(re.findall(r'class="([^"]*)"', html))
    used = set(' '.join(classes).split())
    # Keep generic rules and only those source component rules present in this screen.
    rules = []
    for match in re.finditer(r'([^{}]+)\{([^{}]*)\}', source_css):
        selector, body = match.groups()
        hashes = set(re.findall(r'\.((?:fui|fuv)-[a-f0-9]{9})\b', selector))
        if '@font-face' in selector or ':root' in selector:
            continue
        if hashes and not hashes.intersection(used):
            continue
        rules.append(selector + '{' + recolour(body) + '}')
    original = ROOT / f'assets/content-hub-ui/{name}.png'
    width, height = struct.unpack('>II', original.read_bytes()[16:24])
    svg = ET.Element('{'+SVG+'}svg', {'width': str(width), 'height': str(height), 'viewBox': f'0 0 {width} {height}'})
    ET.SubElement(svg, '{'+SVG+'}title').text = f'Content Hub — {name.replace("-", " ")} — blue theme'
    foreign = ET.SubElement(svg, '{'+SVG+'}foreignObject', {'width':str(width),'height':str(height)})
    wrapper = ET.SubElement(foreign, '{'+XHTML+'}div', {'class':'render-root'})
    style = ET.SubElement(wrapper, '{'+XHTML+'}style')
    style.text = ''.join(fonts) + reset + ''.join(rules) + geometry + theme
    plane = ET.SubElement(wrapper, '{'+XHTML+'}div', {'class':'fui-full'})
    parser = SourceHTML(plane)
    parser.feed(html)
    if name == 'analytics':
        prepare_analytics(svg)
    ET.ElementTree(svg).write(OUT / (name+'.svg'), encoding='utf-8', xml_declaration=True)
    results.append({'file':name+'.svg','width':width,'height':height,'source':key})

OUT.joinpath('manifest.json').write_text(json.dumps({'palette':{'accent':'#0171E3','background':'#FFFFFF','surface':'#F5F5F7','text':'#1D1D1F','muted':'#86868B'},'screens':results},indent=2)+'\n')
# Rebuild the native-preview icons with the same XML-safe colour conversion.
# Keep the existing URL map (including cache versions) used by theme.js.
theme_script = OUT / 'theme.js'
if theme_script.exists():
    icon_map = re.search(r'const icons=(\{[^\n]+\});', theme_script.read_text())
    if icon_map:
        for original, themed in json.loads(icon_map.group(1)).items():
            target = ROOT / themed.split('?', 1)[0]
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(recolour_svg(asset(original).read_bytes()))
print(json.dumps({'rendered':len(results),'embedded_assets':len(asset_cache),'tokens':len(theme_tokens)}))
