//! `GET /zoron/boot.css`: the saved theme's first frame. app.css imports it, so the browser holds its first paint
//! until it has loaded, and the frames before Zoron's script runs (about 150 ms of a refresh, while core's bundle
//! loads) already show the site's own background, backdrop, texture and spinner instead of the default look's.
//!
//! Every rule is scoped to `html:not([data-zoron])`: once the script paints the theme, the same values come from
//! buildCss() (lib/theme.ts) and app.css, so nothing changes on screen. The functions here mirror the theme.ts and
//! color.ts code named on each; `boot-cases.json` holds expected output that both sides' tests check.
//!
//! It also carries the stored theme itself as `--zoron-boot-theme` (a CSS string of its JSON), which the script reads
//! before core mounts: no wait for a fetch on a first visit, and no stale cached look after an admin saved a new one.

use serde_json::Value;

type Rgb = [f64; 3];

/// A look's first frame defaults, as lib/theme.ts has them.
struct Defaults {
    accent: &'static str,
    accent_2: &'static str,
    background: &'static str,
    surface: &'static str,
    text: &'static str,
    /// Background, surface, text and accent; None derives light mode (lightBase()).
    light: Option<[&'static str; 4]>,
    backdrop: &'static str,
    backdrop_intensity: f64,
    pattern: &'static str,
    pattern_opacity: f64,
}

/// Steel, `DEFAULT_THEME`'s look: what a site that never saved a theme shows.
const STEEL: Defaults = Defaults {
    accent: "#61a3e6",
    accent_2: "#8bbcef",
    background: "#0d0e10",
    surface: "#161718",
    text: "#e6e8ea",
    light: Some(["#f3f4f6", "#ffffff", "#17181a", "#116bb5"]),
    backdrop: "solid",
    backdrop_intensity: 0.0,
    pattern: "none",
    pattern_opacity: 0.0,
};

/// Carbon, `LEGACY_THEME`'s look: what a stored theme (one with an `accent`) falls back to for a field it lacks.
const CARBON: Defaults = Defaults {
    accent: "#7c9fe0",
    accent_2: "#93b1e9",
    background: "#0c0d10",
    surface: "#15171b",
    text: "#e6e8ec",
    light: None,
    backdrop: "spotlight",
    backdrop_intensity: 22.0,
    pattern: "noise",
    pattern_opacity: 30.0,
};

const BACKGROUND_DIM: f64 = 70.0;

const BACKDROPS: [&str; 4] = ["aurora", "spotlight", "mesh", "solid"];
const PATTERNS: [&str; 4] = ["none", "grid", "dots", "noise"];
const MOTIONS: [&str; 3] = ["full", "subtle", "none"];
const MAX_URL: usize = 2048;

/// The backdrops' light fields, as page.css draws `html[data-zoron-backdrop=…]::before`; keep both in step.
fn backdrop_layers(backdrop: &str) -> Option<&'static str> {
    Some(match backdrop {
        "aurora" => {
            "radial-gradient(44vmax 34vmax at 30% 22%,var(--zoron-field-1),transparent 70%),radial-gradient(38vmax 30vmax at 80% 24%,var(--zoron-field-2),transparent 70%),radial-gradient(50vmax 34vmax at 58% 86%,var(--zoron-field-3),transparent 70%)"
        }
        "spotlight" => {
            "radial-gradient(60vmax 36vmax at 55% 12%,var(--zoron-field-1),transparent 72%),radial-gradient(32vmax 22vmax at 66% 14%,var(--zoron-field-2),transparent 70%)"
        }
        "mesh" => {
            "radial-gradient(40vmax 32vmax at 20% 18%,var(--zoron-field-1),transparent 70%),radial-gradient(40vmax 32vmax at 84% 20%,var(--zoron-field-2),transparent 70%),radial-gradient(40vmax 32vmax at 80% 84%,var(--zoron-field-1),transparent 70%),radial-gradient(40vmax 32vmax at 20% 82%,var(--zoron-field-3),transparent 70%)"
        }
        _ => return None,
    })
}

/// The textures, as page.css draws `html[data-zoron-pattern=…]::after`; keep both in step.
fn pattern_rules(pattern: &str) -> Option<&'static str> {
    Some(match pattern {
        "grid" => {
            "background-image:linear-gradient(var(--zoron-pattern-color) 1px,transparent 1px),linear-gradient(90deg,var(--zoron-pattern-color) 1px,transparent 1px);background-size:48px 48px;mask-image:radial-gradient(ellipse 90% 70% at 50% 0%,#000 35%,transparent 100%);"
        }
        "dots" => {
            "background-image:radial-gradient(var(--zoron-pattern-color) 1.2px,transparent 1.6px);background-size:22px 22px;mask-image:radial-gradient(ellipse 90% 75% at 50% 0%,#000 40%,transparent 100%);"
        }
        "noise" => {
            "opacity:var(--zoron-noise-opacity);background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\");"
        }
        _ => return None,
    })
}

fn is_hex(v: &str) -> bool {
    v.len() == 7 && v.starts_with('#') && v.as_bytes()[1..].iter().all(u8::is_ascii_hexdigit)
}

/// normalizeTheme()'s `color()`.
fn color(theme: &Value, key: &str, fallback: &str) -> String {
    match theme[key].as_str() {
        Some(v) if is_hex(v) => v.to_ascii_lowercase(),
        _ => fallback.to_owned(),
    }
}

/// normalizeTheme()'s `optionalColor()`: None for "use the derived one" (stored empty, or a missing or invalid value
/// whose default is empty).
fn optional_color(theme: &Value, key: &str, fallback: Option<&str>) -> Option<String> {
    match theme[key].as_str() {
        Some("") => None,
        Some(v) if is_hex(v) => Some(v.to_ascii_lowercase()),
        _ => fallback.map(str::to_owned),
    }
}

/// normalizeTheme()'s `int()`, rounding as Math.round does.
fn int(theme: &Value, key: &str, min: f64, max: f64, fallback: f64) -> f64 {
    match theme[key].as_f64() {
        Some(v) if v.is_finite() => (v + 0.5).floor().clamp(min, max),
        _ => fallback,
    }
}

fn choice<'a>(theme: &Value, key: &str, list: &[&'a str], fallback: &'a str) -> &'a str {
    theme[key]
        .as_str()
        .and_then(|v| list.iter().copied().find(|item| *item == v))
        .unwrap_or(fallback)
}

/// normalizeTheme()'s `backgroundImage`: SAFE_URL, at most 2048 characters.
fn image(theme: &Value) -> Option<String> {
    let url = theme["backgroundImage"].as_str()?;
    let lower = url.to_ascii_lowercase();
    let rest = lower
        .strip_prefix("https://")
        .or_else(|| lower.strip_prefix("http://"))
        .or_else(|| lower.strip_prefix('/').filter(|rest| !rest.starts_with('/')))?;
    let bad = |c: char| {
        c.is_control()
            || c.is_whitespace()
            || matches!(c, '"' | '\'' | '(' | ')' | '\\' | '<' | '>' | ';' | '{' | '}')
    };
    (!rest.is_empty() && url.len() <= MAX_URL && !url.chars().any(bad)).then(|| url.to_owned())
}

// color.ts

fn rgb(hex: &str) -> Rgb {
    let n = u32::from_str_radix(&hex[1..], 16).unwrap_or(0);
    [
        ((n >> 16) & 255) as f64,
        ((n >> 8) & 255) as f64,
        (n & 255) as f64,
    ]
}

fn to_hex(c: Rgb) -> String {
    let byte = |v: f64| (v.clamp(0.0, 255.0) + 0.5).floor() as u8;
    format!("#{:02x}{:02x}{:02x}", byte(c[0]), byte(c[1]), byte(c[2]))
}

/// `weight` is how much of `a` ends up in the result.
fn mix(a: &str, b: &str, weight: f64) -> String {
    let (x, y) = (rgb(a), rgb(b));
    to_hex([0, 1, 2].map(|i| x[i] * weight + y[i] * (1.0 - weight)))
}

/// A number as JavaScript prints it, after Math.round(v * 1000) / 1000.
fn thousandths(v: f64) -> String {
    format!("{}", (v * 1000.0 + 0.5).floor() / 1000.0)
}

fn alpha(hex: &str, a: f64) -> String {
    let [r, g, b] = rgb(hex);
    format!("rgba({r}, {g}, {b}, {})", thousandths(a))
}

fn luminance(hex: &str) -> f64 {
    let [r, g, b] = rgb(hex).map(|v| {
        let c = v / 255.0;
        if c <= 0.03928 {
            c / 12.92
        } else {
            ((c + 0.055) / 1.055).powf(2.4)
        }
    });
    0.2126 * r + 0.7152 * g + 0.0722 * b
}

fn contrast(a: &str, b: &str) -> f64 {
    let (x, y) = (luminance(a), luminance(b));
    let (hi, lo) = if x >= y { (x, y) } else { (y, x) };
    (hi + 0.05) / (lo + 0.05)
}

/// `c` pulled toward `ink` just far enough to read on every paper.
fn readable(c: &str, ink: &str, papers: &[&str], ratio: f64) -> String {
    [1.0, 0.84, 0.7, 0.56, 0.42, 0.28]
        .iter()
        .map(|&w| mix(c, ink, w))
        .find(|v| papers.iter().all(|p| contrast(v, p) >= ratio))
        .unwrap_or_else(|| ink.to_owned())
}

/// One scheme's base colours, and the accent its indicators take.
struct Scheme {
    background: String,
    surface: String,
    text: String,
    accent: String,
}

/// The values the first frame paints for one scheme, named as buildCss() names them.
fn scheme_vars(look: &Look, s: &Scheme, dark: bool, out: &mut String) {
    let paper = mix(
        &s.accent,
        if dark { &s.surface } else { &s.background },
        if dark { 0.16 } else { 0.1 },
    );
    let accent_ui = readable(
        &s.accent,
        &s.text,
        &[s.surface.as_str(), s.background.as_str(), paper.as_str()],
        3.0,
    );
    let intensity = (look.backdrop_intensity / 100.0) * if dark { 1.0 } else { 0.55 };
    let pattern = look.pattern_opacity / 100.0;
    let vars = [
        ("--zoron-boot-bg", s.background.clone()),
        ("--zoron-boot-accent", accent_ui),
        ("--zoron-field-1", alpha(&look.accent, (0.8 * intensity).min(1.0))),
        ("--zoron-field-2", alpha(&look.accent_2, (0.6 * intensity).min(1.0))),
        (
            "--zoron-field-3",
            alpha(&mix(&look.accent, &look.accent_2, 0.5), (0.45 * intensity).min(1.0)),
        ),
        (
            "--zoron-pattern-color",
            alpha(&s.text, (if dark { 0.16 } else { 0.18 }) * pattern),
        ),
        (
            "--zoron-noise-opacity",
            thousandths((if dark { 0.22 } else { 0.14 }) * pattern),
        ),
    ];
    for (name, value) in vars {
        out.push_str(name);
        out.push(':');
        out.push_str(&value);
        out.push(';');
    }
    if look.image.is_some() {
        // buildCss()'s veil: the page colour over the image, `backgroundDim` percent strong
        out.push_str(&format!(
            "--zoron-boot-veil:color-mix(in srgb,{} {}%,transparent);",
            s.background, look.background_dim
        ));
    }
}

/// The fields of the normalized theme the first frame shows.
struct Look {
    accent: String,
    accent_2: String,
    dark: Scheme,
    light: Scheme,
    backdrop: &'static str,
    backdrop_intensity: f64,
    animate: bool,
    pattern: &'static str,
    pattern_opacity: f64,
    image: Option<String>,
    background_dim: f64,
}

impl Look {
    fn of(theme: &Value) -> Self {
        // normalizeTheme(): a stored theme Studio saved (every one has an accent) keeps Carbon for what it lacks
        let d = if theme.get("accent").is_some() {
            &CARBON
        } else {
            &STEEL
        };
        let light_default = |i: usize| d.light.map(|l| l[i]);
        let accent = color(theme, "accent", d.accent);
        let background = color(theme, "background", d.background);
        // lightBase()
        let ink = mix(&background, "#0b0b10", 0.5);
        let light = Scheme {
            text: optional_color(theme, "lightText", light_default(2)).unwrap_or_else(|| {
                if luminance(&ink) < 0.03 {
                    ink
                } else {
                    "#14141c".to_owned()
                }
            }),
            background: optional_color(theme, "lightBackground", light_default(0))
                .unwrap_or_else(|| mix(&accent, "#f4f4f7", 0.05)),
            surface: optional_color(theme, "lightSurface", light_default(1))
                .unwrap_or_else(|| mix(&accent, "#ffffff", 0.015)),
            accent: optional_color(theme, "lightAccent", light_default(3))
                .unwrap_or_else(|| accent.clone()),
        };
        let backdrop = choice(theme, "backdrop", &BACKDROPS, d.backdrop);
        let motion = choice(theme, "motion", &MOTIONS, "full");
        let pattern_opacity = int(theme, "patternOpacity", 0.0, 100.0, d.pattern_opacity);

        Self {
            accent_2: color(theme, "accent2", d.accent_2),
            dark: Scheme {
                background,
                surface: color(theme, "surface", d.surface),
                text: color(theme, "text", d.text),
                accent: accent.clone(),
            },
            light,
            backdrop,
            backdrop_intensity: int(theme, "backdropIntensity", 0.0, 100.0, d.backdrop_intensity),
            // themeAttributes()'s zoronAnimate
            animate: theme["backdropAnimate"].as_bool().unwrap_or(false)
                && motion == "full"
                && backdrop != "solid",
            // themeAttributes()'s zoronPattern
            pattern: if pattern_opacity > 0.0 {
                choice(theme, "pattern", &PATTERNS, d.pattern)
            } else {
                "none"
            },
            pattern_opacity,
            image: image(theme),
            background_dim: int(theme, "backgroundDim", 0.0, 95.0, BACKGROUND_DIM),
            accent,
        }
    }
}

/// `value` as a CSS string: quotes and backslashes escaped, control characters as hex escapes.
fn css_string(value: &str) -> String {
    let mut out = String::with_capacity(value.len() + 2);
    out.push('"');
    for c in value.chars() {
        match c {
            '"' | '\\' => {
                out.push('\\');
                out.push(c);
            }
            c if c.is_control() => out.push_str(&format!("\\{:x} ", c as u32)),
            c => out.push(c),
        }
    }
    out.push('"');
    out
}

/// The stylesheet for one stored theme string (empty: the default look).
pub(crate) fn css(stored: &str) -> String {
    let theme = crate::routes::parse(stored).unwrap_or(Value::Null);
    let look = Look::of(&theme);
    let mut out = String::with_capacity(stored.len() + 2048);

    // no scheme attribute (panels before 1.2.11, until the script sets it) is core's default, dark
    out.push_str("html:not([data-zoron]){--zoron-boot-theme:");
    out.push_str(&css_string(&theme.to_string()));
    out.push(';');
    scheme_vars(&look, &look.dark, true, &mut out);
    out.push_str("}\n");
    out.push_str("html[data-mantine-color-scheme=\"light\"]:not([data-zoron]){");
    scheme_vars(&look, &look.light, false, &mut out);
    out.push_str("}\n");
    // core's pure black variant pins the page colour over Zoron's
    out.push_str("html[data-mantine-color-scheme=\"dark\"][data-theme-variant=\"pure-black\"]:not([data-zoron]){--zoron-boot-bg:#000000;}\n");

    if let Some(url) = &look.image {
        out.push_str(&format!(
            "html:not([data-zoron]){{background-image:linear-gradient(var(--zoron-boot-veil),var(--zoron-boot-veil)),url(\"{url}\");background-size:cover;background-position:center;background-attachment:fixed;}}\n"
        ));
    } else if let Some(layers) = backdrop_layers(look.backdrop) {
        out.push_str("html:not([data-zoron])::before{content:\"\";position:fixed;z-index:-1;pointer-events:none;inset:-12vmax;filter:blur(40px);background:");
        out.push_str(layers);
        out.push_str(";}\n");
    }
    if look.animate {
        out.push_str("@media (prefers-reduced-motion:no-preference){html:not([data-zoron])::before{animation:zoron-drift 36s ease-in-out infinite alternate;will-change:transform;}}\n");
    }
    if let Some(rules) = pattern_rules(look.pattern) {
        out.push_str("html:not([data-zoron])::after{content:\"\";position:fixed;z-index:-1;pointer-events:none;inset:0;");
        out.push_str(rules);
        out.push_str("}\n");
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[derive(serde::Deserialize)]
    struct Case {
        name: String,
        theme: Value,
        css: String,
    }

    /// The same cases tests/boot.test.ts checks against buildCss(): what the first frame paints is what the theme
    /// paints once the script runs.
    #[test]
    fn matches_the_shared_cases() {
        let cases: Vec<Case> = serde_json::from_str(include_str!("boot-cases.json")).unwrap();
        assert!(cases.len() >= 5);
        for case in cases {
            let stored = if case.theme.is_null() {
                String::new()
            } else {
                case.theme.to_string()
            };
            assert_eq!(css(&stored), case.css, "case {}", case.name);
        }
    }

    #[test]
    fn colour_maths_matches_color_ts() {
        assert_eq!(mix("#000000", "#ffffff", 0.5), "#808080");
        assert_eq!(alpha("#7c9fe0", 0.176), "rgba(124, 159, 224, 0.176)");
        assert_eq!(alpha("#7c9fe0", 1.0), "rgba(124, 159, 224, 1)");
        assert_eq!(thousandths(0.0), "0");
        assert!((contrast("#000000", "#ffffff") - 21.0).abs() < 1e-9);
    }

    /// Splits the boot theme's CSS string out of `out`: its unescaped content, and the stylesheet around it.
    fn split_theme(out: &str) -> (String, String) {
        let start = out.find("--zoron-boot-theme:\"").unwrap() + "--zoron-boot-theme:\"".len();
        let mut content = String::new();
        let mut chars = out[start..].char_indices();
        let end = loop {
            let (i, c) = chars.next().expect("unterminated string");
            match c {
                '"' => break start + i + 1,
                '\\' => {
                    let (_, next) = chars.next().unwrap();
                    if next.is_ascii_hexdigit() {
                        let mut hex = String::from(next);
                        for (_, h) in chars.by_ref() {
                            if h == ' ' {
                                break;
                            }
                            hex.push(h);
                        }
                        content.push(char::from_u32(u32::from_str_radix(&hex, 16).unwrap()).unwrap());
                    } else {
                        content.push(next);
                    }
                }
                c => content.push(c),
            }
        };
        (content, format!("{}{}", &out[..start], &out[end..]))
    }

    #[test]
    fn hostile_values_never_reach_the_css() {
        let theme = serde_json::json!({
            "accent": "red;}html{color:red",
            "backdrop": "aurora;}",
            "backgroundImage": "/x.png\");}*{color:red",
            "lightText": "#12345",
            "note": "\"}\\\n\u{7}</style>",
        });
        let out = css(&theme.to_string());
        let (content, rest) = split_theme(&out);
        // the theme string holds the JSON exactly, and nothing of it leaks into the rules around it
        assert_eq!(serde_json::from_str::<Value>(&content).unwrap(), theme);
        for leak in ["color:red", "x.png", "</style>", "aurora;"] {
            assert!(!rest.contains(leak), "{leak} in {rest}");
        }
        assert!(rest.contains("--zoron-boot-accent:#7c9fe0;"));
    }

    #[test]
    fn unsafe_images_are_dropped() {
        for url in ["//evil.example/x.png", "javascript:alert(1)", "/a b.png", "/a(b).png", ""] {
            assert_eq!(image(&serde_json::json!({ "backgroundImage": url })), None, "{url}");
        }
        assert_eq!(
            image(&serde_json::json!({ "backgroundImage": "https://cdn.example/bg.webp" })).as_deref(),
            Some("https://cdn.example/bg.webp")
        );
        assert_eq!(
            image(&serde_json::json!({ "backgroundImage": "/assets/bg.png" })).as_deref(),
            Some("/assets/bg.png")
        );
    }
}
