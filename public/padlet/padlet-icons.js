// Pixel-Art HTML5 <canvas> Icon, Stamp, Word Cloud & Note-Skin Renderer for Class Pinboard
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

const ICON_GRIDS = {
  pin_red: {
    palette: { R: "#ef4444", D: "#991b1b", H: "#fca5a5", S: "#94a3b8", K: "#1e293b" },
    rows: [
      ".....KKKKKK.....",
      "....KRRRRRRK....",
      "...KRHHRRRRRK...",
      "...KRHRRRRRRK...",
      "....KDDDDDDK....",
      ".....KRRRRK.....",
      "....KRRRRRRK....",
      "...KDDDDDDDDK...",
      "...KKKKKKKKKK...",
      ".......SS.......",
      ".......SS.......",
      ".......SS.......",
      ".......SS.......",
      ".......SK.......",
      "........K.......",
      "................"
    ]
  },
  pin_gold: {
    palette: { R: "#f59e0b", D: "#b45309", H: "#fef08a", S: "#cbd5e1", K: "#451a03" },
    rows: [
      ".....KKKKKK.....",
      "....KRRRRRRK....",
      "...KRHHRRRRRK...",
      "...KRHRRRRRRK...",
      "....KDDDDDDK....",
      ".....KRRRRK.....",
      "....KRRRRRRK....",
      "...KDDDDDDDDK...",
      "...KKKKKKKKKK...",
      ".......SS.......",
      ".......SS.......",
      ".......SS.......",
      ".......SS.......",
      ".......SK.......",
      "........K.......",
      "................"
    ]
  },
  pin_cyan: {
    palette: { R: "#06b6d4", D: "#0e7490", H: "#a5f3fc", S: "#94a3b8", K: "#083344" },
    rows: [
      ".....KKKKKK.....",
      "....KRRRRRRK....",
      "...KRHHRRRRRK...",
      "...KRHRRRRRRK...",
      "....KDDDDDDK....",
      ".....KRRRRK.....",
      "....KRRRRRRK....",
      "...KDDDDDDDDK...",
      "...KKKKKKKKKK...",
      ".......SS.......",
      ".......SS.......",
      ".......SS.......",
      ".......SS.......",
      ".......SK.......",
      "........K.......",
      "................"
    ]
  },
  pin_green: {
    palette: { R: "#10b981", D: "#047857", H: "#a7f3d0", S: "#94a3b8", K: "#064e3b" },
    rows: [
      ".....KKKKKK.....",
      "....KRRRRRRK....",
      "...KRHHRRRRRK...",
      "...KRHRRRRRRK...",
      "....KDDDDDDK....",
      ".....KRRRRK.....",
      "....KRRRRRRK....",
      "...KDDDDDDDDK...",
      "...KKKKKKKKKK...",
      ".......SS.......",
      ".......SS.......",
      ".......SS.......",
      ".......SS.......",
      ".......SK.......",
      "........K.......",
      "................"
    ]
  },
  pin_purple: {
    palette: { R: "#8b5cf6", D: "#5b21b6", H: "#ddd6fe", S: "#94a3b8", K: "#2e1065" },
    rows: [
      ".....KKKKKK.....",
      "....KRRRRRRK....",
      "...KRHHRRRRRK...",
      "...KRHRRRRRRK...",
      "....KDDDDDDK....",
      ".....KRRRRK.....",
      "....KRRRRRRK....",
      "...KDDDDDDDDK...",
      "...KKKKKKKKKK...",
      ".......SS.......",
      ".......SS.......",
      ".......SS.......",
      ".......SS.......",
      ".......SK.......",
      "........K.......",
      "................"
    ]
  },
  golden_pin: {
    palette: { G: "#fbbf24", L: "#fef08a", D: "#b45309", K: "#451a03" },
    rows: [
      ".......KK.......",
      "......KLLK......",
      ".....KLGGLK.....",
      ".KKKKKGGGGKKKKK.",
      "KLLGGGGGGGGGGLLK",
      ".KGGGGGGGGGGGGK.",
      "..KGGGGGGGGGGK..",
      "...KGGGGGGGGK...",
      "...KGGGGGGGGK...",
      "..KGGGGDDGGGGK..",
      "..KGGDD..DDGGK..",
      ".KGGD......DGGK.",
      ".KKK........KKK.",
      "................",
      "................",
      "................"
    ]
  },
  hof_trophy: {
    palette: { G: "#fbbf24", L: "#fef08a", D: "#b45309", K: "#451a03" },
    rows: [
      "..KKKKKKKKKKKK..",
      ".KLLGGGGGGGGLLK.",
      "KLGKLLGGGGGGKGLK",
      "KGK.KLLGGGGK.KGK",
      "KGK.KGGGGGGK.KGK",
      ".KK..KGGGGK..KK.",
      ".....KGGGGK.....",
      "......KDDK......",
      "......KGGK......",
      ".....KGGGGK.....",
      "....KDDDDDDK....",
      "...KKKKKKKKKK...",
      "...KGGGGGGGGK...",
      "...KKKKKKKKKK...",
      "................",
      "................"
    ]
  },
  vocab_star: {
    palette: { E: "#10b981", L: "#a7f3d0", D: "#047857", G: "#fef08a", K: "#064e3b" },
    rows: [
      "......KKKK......",
      "....KKLEELKK....",
      "...KLEEEEEELK...",
      "..KLEEEGGEEELK..",
      ".KLEEEGLLGEEELK.",
      ".KEEEGGGGGGEEEK.",
      ".KEEEGGLLGGEEEK.",
      ".KEEEEGGGGEEEEK.",
      "..KEEEG..GEEEK..",
      "..KDEEEEEEEEDK..",
      "...KDDDDDDDDK...",
      "....KKKKKKKK....",
      ".....KD..DK.....",
      "....KDK..KDK....",
      "................",
      "................"
    ]
  },
  word_wizard: {
    palette: { P: "#8b5cf6", D: "#5b21b6", L: "#ddd6fe", G: "#fbbf24", K: "#2e1065" },
    rows: [
      "........KK......",
      ".......KPPK.....",
      "......KLPPPK....",
      ".....KLPPGPPK...",
      "....KLPPPPPPPK..",
      "....KPPPPPPPPK..",
      "...KPPPGPPPPPPK.",
      "...KGGGGGGGGGGK.",
      ".KKKKKKKKKKKKKK.",
      "KLLPPPPPPPPPPDDK",
      ".KKKKKKKKKKKKKK.",
      "................",
      "....G......G....",
      "...GGG....GGG...",
      "....G......G....",
      "................"
    ]
  },
  envelope_sealed: {
    palette: { P: "#fef3c7", S: "#fde68a", B: "#d97706", K: "#78350f", R: "#dc2626", H: "#fca5a5" },
    rows: [
      "................",
      ".KKKKKKKKKKKKKK.",
      "KPPPPPPPPPPPPPPK",
      "KPKPPPPPPPPPPKPK",
      "KPPKPPPPPPPPKPPK",
      "KPPPKPPPPPPKPPPK",
      "KSSSSKRRRRKSSSSK",
      "KSSSSKRHHRKSSSSK",
      "KSSSKRRRRRRKSSSK",
      "KSSKPPKRRKPPKSSK",
      "KSKPPPPPPPPPPKSK",
      "KPPPPPPPPPPPPPPK",
      "KBBBBBBBBBBBBBBK",
      ".KKKKKKKKKKKKKK.",
      "................",
      "................"
    ]
  },
  envelope_open: {
    palette: { P: "#fef3c7", W: "#ffffff", B: "#d97706", K: "#78350f", C: "#0284c7" },
    rows: [
      "......KKKK......",
      "....KKPPPPKK....",
      "..KKWWWWWWWWKK..",
      ".KWWCCCCCCCCWWK.",
      "KWWWWWWWWWWWWWWK",
      "KWWCCCCCCCCCCWWK",
      "KPKWWWWWWWWWWKPK",
      "KPPKWWWWWWWWKPPK",
      "KPPPKKKKKKKKPPPK",
      "KPPPPPPPPPPPPPPK",
      "KPPPPPPPPPPPPPPK",
      "KBBBBBBBBBBBBBBK",
      ".KKKKKKKKKKKKKK.",
      "................",
      "................",
      "................"
    ]
  },
  lock_closed: {
    palette: { G: "#f59e0b", L: "#fde68a", D: "#b45309", S: "#cbd5e1", K: "#1e293b" },
    rows: [
      ".....KKKKKK.....",
      "....KSSSSSSK....",
      "...KSSKKKKSSK...",
      "...KSK....KSK...",
      "...KSK....KSK...",
      "..KKKKKKKKKKKK..",
      "..KLLGGGGGGGGK..",
      "..KLGGGGGGGGGK..",
      "..KGGGGKKGGGGK..",
      "..KGGGGKKGGGGK..",
      "..KGGGGG.GGGGK..",
      "..KDDDDDDDDDDK..",
      "..KKKKKKKKKKKK..",
      "................",
      "................",
      "................"
    ]
  },
  lock_open: {
    palette: { G: "#10b981", L: "#a7f3d0", D: "#047857", S: "#cbd5e1", K: "#1e293b" },
    rows: [
      ".......KKKKKK...",
      "......KSSSSSSK..",
      ".....KSSKKKKSSK.",
      ".....KSK....KSK.",
      ".....KSK....KK..",
      "..KKKKKKKKKK....",
      "..KLLGGGGGGK....",
      "..KLGGGGGGGK....",
      "..KGGGKKGGGK....",
      "..KGGGKKGGGK....",
      "..KGGGGGGGGK....",
      "..KDDDDDDDDK....",
      "..KKKKKKKKKK....",
      "................",
      "................",
      "................"
    ]
  },
  heart_empty: {
    palette: { K: "#64748b", W: "#f8fafc" },
    rows: [
      "................",
      "..KKKK....KKKK..",
      ".KWWWWK..KWWWWK.",
      "KWWWWWWKKWWWWWWK",
      "KWWWWWWWWWWWWWWK",
      "KWWWWWWWWWWWWWWK",
      "KWWWWWWWWWWWWWWK",
      ".KWWWWWWWWWWWWK.",
      "..KWWWWWWWWWWK..",
      "...KWWWWWWWWK...",
      "....KWWWWWWK....",
      ".....KWWWWK.....",
      "......KWWK......",
      ".......KK.......",
      "................",
      "................"
    ]
  },
  heart_filled: {
    palette: { R: "#f43f5e", H: "#fda4af", D: "#be123c", K: "#881337" },
    rows: [
      "................",
      "..KKKK....KKKK..",
      ".KRHHRK..KRRRRK.",
      "KRHRRRRKKRRRRRRK",
      "KRRRRRRRRRRRRRRK",
      "KRRRRRRRRRRRRRRK",
      "KRRRRRRRRRRRRDRK",
      ".KRRRRRRRRRRDRK.",
      "..KRRRRRRRRDRK..",
      "...KRRRRRRDRK...",
      "....KRRRRDRK....",
      ".....KRRDRK.....",
      "......KDDK......",
      ".......KK.......",
      "................",
      "................"
    ]
  },
  comment_bubble: {
    palette: { W: "#e0f2fe", B: "#38bdf8", K: "#0c4a6e" },
    rows: [
      "................",
      "..KKKKKKKKKKKK..",
      ".KWWWWWWWWWWWWK.",
      "KWWWWWWWWWWWWWWK",
      "KWWKKWWKKWWKKWWK",
      "KWWWWWWWWWWWWWWK",
      "KWWWWWWWWWWWWWWK",
      "KBBBBBBBBBBBBBBK",
      ".KKKKWWWWKKKKKK.",
      "....KWWWK.......",
      "...KWWK.........",
      "...KKK..........",
      "................",
      "................",
      "................",
      "................"
    ]
  },
  praise_spark: {
    palette: { G: "#fbbf24", L: "#fef08a", C: "#38bdf8" },
    rows: [
      ".......GG.......",
      ".......LL.......",
      "......GLLG......",
      "..C...GLLG...C..",
      ".CCC.GGLLGG.CCC.",
      "..C.GLLLLLLG.C..",
      "...GGLLLLLLGG...",
      "...GLLLLLLLLG...",
      "...GGLLLLLLGG...",
      "....GLLLLLLG....",
      "..C..GGLLGG..C..",
      ".CCC..GLLG..CCC.",
      "..C...GLLG...C..",
      ".......LL.......",
      ".......GG.......",
      "................"
    ]
  },
  spotlight_beam: {
    palette: { G: "#fde047", L: "#fef9c3", S: "#475569", K: "#0f172a" },
    rows: [
      "..KKKKK.........",
      ".KSSSSSK........",
      ".KSSKLLGK.......",
      ".KSSKLGGGK......",
      "..KKKGGGGGK.....",
      ".....GGGGGGK....",
      "......GGGGGGG...",
      ".......GGGGGGGG.",
      "........GGGGGGGG",
      ".........GGGGGGG",
      "..........GGGGGG",
      "...........LLLLL",
      "................",
      "................",
      "................",
      "................"
    ]
  },
  arrow_left: {
    palette: { W: "#f8fafc", C: "#38bdf8", K: "#0f172a" },
    rows: [
      "................",
      "......KK........",
      ".....KWWK.......",
      "....KWWWK.......",
      "...KWWWWKKKKKKK.",
      "..KWWWWWWWWWWWWK",
      ".KWWWWWWWWWWWWWK",
      "KCCCCCCCCCCCCCCK",
      ".KCCCCCCCCCCCCCK",
      "..KCCCCCKKKKKKK.",
      "...KCCCCK.......",
      "....KCCCK.......",
      ".....KCCK.......",
      "......KK........",
      "................",
      "................"
    ]
  },
  arrow_right: {
    palette: { W: "#f8fafc", C: "#38bdf8", K: "#0f172a" },
    rows: [
      "................",
      "........KK......",
      ".......KWWK.....",
      ".......KWWWK....",
      ".KKKKKKKWWWWK...",
      "KWWWWWWWWWWWWK..",
      "KWWWWWWWWWWWWWK.",
      "KCCCCCCCCCCCCCCK",
      ".KCCCCCCCCCCCCCK",
      ".KKKKKKKCCCCCK..",
      ".......KCCCCK...",
      ".......KCCCK....",
      ".......KCCK.....",
      "........KK......",
      "................",
      "................"
    ]
  },
  warning_shield: {
    palette: { R: "#ef4444", D: "#991b1b", Y: "#fef08a", W: "#ffffff", K: "#450a0a" },
    rows: [
      "......KKKK......",
      "...KKKRRRRKKK...",
      "..KRRRRRRRRRRK..",
      ".KRRRRRWWWRRRRK.",
      ".KRRRRRWWWRRRRK.",
      ".KRRRRRWWWRRRRK.",
      ".KRRRRRWWWRRRRK.",
      ".KRRRRRWWWRRRRK.",
      "..KRRRRRRRRRRK..",
      "..KRRRRWWWRRRK..",
      "...KRRRWWWRRK...",
      "....KDDDDDDK....",
      ".....KDDDDK.....",
      "......KKKK......",
      "................",
      "................"
    ]
  },
  minigame_pad: {
    palette: { B: "#6366f1", L: "#a5b4fc", D: "#312e81", Y: "#fbbf24", R: "#f43f5e", W: "#f8fafc", K: "#1e1b4b" },
    rows: [
      "................",
      "................",
      "..KKKKKKKKKKKK..",
      ".KLLLLLLLLLLLLK.",
      "KLBBBBBBBBBBBBLK",
      "KBBWWBBBBBBYYBBK",
      "KBWWWWBBBBBRRBBK",
      "KBBWWBBBBBBBBBBK",
      "KBBBBBBBBBBBBBBK",
      "KBDDDDKKKKDDDDBK",
      "KDDDDK....KDDDDK",
      ".KKKK......KKKK.",
      "................",
      "................",
      "................",
      "................"
    ]
  },
  print_sheet: {
    palette: { W: "#f8fafc", S: "#94a3b8", D: "#475569", C: "#38bdf8", K: "#0f172a" },
    rows: [
      "...KKKKKKKKKK...",
      "...KWWWWWWWWK...",
      "...KWWWWWWWWK...",
      "...KWWWWWWWWK...",
      ".KKKKKKKKKKKKKK.",
      "KSSSSSSSSSSSSSSK",
      "KSSSSSSSSSSCCSSK",
      "KDDDDDDDDDDDDDDK",
      "KDDKKKKKKKKKKDDK",
      "KDDKWWWWWWWWKDDK",
      ".KKKWWKKKKWWKKK.",
      "...KWWWWWWWWK...",
      "...KWWKKKKWWK...",
      "...KWWWWWWWWK...",
      "...KKKKKKKKKK...",
      "................"
    ]
  },
  sync_arrows: {
    palette: { C: "#22d3ee", D: "#0891b2", K: "#083344" },
    rows: [
      "................",
      "....KKKKKKKK....",
      "...KCCCCCCCCK...",
      "..KCCKKKKKKCCK..",
      ".KCCK.....KCCCK.",
      "....K....KCCCCCK",
      "..........KCCCK.",
      "...........KCK..",
      "..KCK...........",
      ".KCCCK..........",
      "KCCCCCK....K....",
      ".KCCCK.....KCCK.",
      "..KCCKKKKKKCCK..",
      "...KDDDDDDDDK...",
      "....KKKKKKKK....",
      "................"
    ]
  },
  cloud_words: {
    palette: { W: "#f8fafc", B: "#bae6fd", C: "#0284c7", K: "#0c4a6e" },
    rows: [
      "................",
      "......KKKK......",
      "....KKWWWWKK....",
      "...KWWWWWWWWK...",
      "..KWWWWWWWWWWKK.",
      ".KWWCCCWWWWWWWWK",
      "KWWWWWWWWCCCWWWK",
      "KWWCCCCCWWWWWWWK",
      "KBBBBBBBBBBBBBBK",
      ".KKKKKKKKKKKKKK.",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................"
    ]
  },
  checklist_icon: {
    palette: { W: "#f8fafc", G: "#10b981", B: "#d97706", S: "#94a3b8", K: "#1e293b" },
    rows: [
      ".....KKKKKK.....",
      "....KSSSSSSK....",
      "..KKKKKKKKKKKK..",
      ".KBBBBBBBBBBBBK.",
      ".KBWWWWWWWWWWBK.",
      ".KBWWGWWWWWWWBK.",
      ".KBWGWKKKWWWWBK.",
      ".KBWWWWWWWWWWBK.",
      ".KBWWGWWWWWWWBK.",
      ".KBWGWKKKWWWWBK.",
      ".KBWWWWWWWWWWBK.",
      ".KBWWWWWWWWWWBK.",
      ".KBBBBBBBBBBBBK.",
      "..KKKKKKKKKKKK..",
      "................",
      "................"
    ]
  },
  template_stack: {
    palette: { Y: "#fef08a", C: "#bae6fd", P: "#ddd6fe", K: "#1e293b" },
    rows: [
      "....KKKKKKKKKK..",
      "...KPPPPPPPPPPK.",
      "..KKKKKKKKKKPPK.",
      ".KCCCCCCCCCCKPK.",
      "KKKKKKKKKKCCKK..",
      "KYYYYYYYYYYKCK..",
      "KYYKKKKKKYYKK...",
      "KYYYYYYYYYYK....",
      "KYYKKKKYYYYK....",
      "KYYYYYYYYYYK....",
      "KKKKKKKKKKKK....",
      "................",
      "................",
      "................",
      "................",
      "................"
    ]
  },
  plus_note: {
    palette: { Y: "#fef08a", G: "#f59e0b", W: "#ffffff", K: "#1e293b" },
    rows: [
      ".KKKKKKKKKKKKKK.",
      "KYYYYYYYYYYYYYYK",
      "KYYYYYYKKYYYYYYK",
      "KYYYYYYKKYYYYYYK",
      "KYYYYYYKKYYYYYYK",
      "KYYYYYYKKYYYYYYK",
      "KYYKKKKKKKKKKYYK",
      "KYYKKKKKKKKKKYYK",
      "KYYYYYYKKYYYYYYK",
      "KYYYYYYKKYYYYYYK",
      "KYYYYYYKKYYYYYYK",
      "KYYYYYYKKYYYYYYK",
      "KGGGGGGGGGGGGGGK",
      ".KKKKKKKKKKKKKK.",
      "................",
      "................"
    ]
  },
  trash_bin: {
    palette: { R: "#f87171", D: "#b91c1c", S: "#cbd5e1", K: "#450a0a" },
    rows: [
      ".....KKKKKK.....",
      "..KKKKKKKKKKKK..",
      ".KRRRRRRRRRRRRK.",
      "..KKKKKKKKKKKK..",
      "...KSSSSSSSSK...",
      "...KSKSSKSSSK...",
      "...KSKSSKSSSK...",
      "...KSKSSKSSSK...",
      "...KSKSSKSSSK...",
      "...KSKSSKSSSK...",
      "...KSKSSKSSSK...",
      "...KDDDDDDDDK...",
      "....KKKKKKKK....",
      "................",
      "................",
      "................"
    ]
  },
  check_ok: {
    palette: { G: "#10b981", L: "#a7f3d0", K: "#064e3b" },
    rows: [
      "................",
      "............KK..",
      "...........KGGK.",
      "..........KGGGK.",
      ".........KGGGGK.",
      "........KGGGGK..",
      "..KK...KGGGGK...",
      ".KGGK.KGGGGK....",
      ".KGGGKGGGGK.....",
      "..KGGGGGGK......",
      "...KGGGGK.......",
      "....KGGK........",
      ".....KK.........",
      "................",
      "................",
      "................"
    ]
  },
  cross_reject: {
    palette: { R: "#ef4444", K: "#450a0a" },
    rows: [
      "................",
      "..KK........KK..",
      ".KRRK......KRRK.",
      ".KRRRK....KRRRK.",
      "..KRRRK..KRRRK..",
      "...KRRRKKRRRK...",
      "....KRRRRRRK....",
      ".....KRRRRK.....",
      "....KRRRRRRK....",
      "...KRRRKKRRRK...",
      "..KRRRK..KRRRK..",
      ".KRRRK....KRRRK.",
      ".KRRK......KRRK.",
      "..KK........KK..",
      "................",
      "................"
    ]
  },
  image_frame: {
    palette: { B: "#bae6fd", G: "#34d399", D: "#059669", Y: "#fde047", W: "#ffffff", K: "#0f172a" },
    rows: [
      ".KKKKKKKKKKKKKK.",
      "KWWWWWWWWWWWWWWK",
      "KWBBBBBBBBBBBBWK",
      "KWBBBBBBBBYYBBWK",
      "KWBBBBBBBBYYBBWK",
      "KWBBBBBBBBBBBBWK",
      "KWBBBGGGBBBBBBWK",
      "KWBBGGGGGBGGBBWK",
      "KWBGGGGGGGGGGBWK",
      "KWDDDDDDDDDDDDWK",
      "KWWWWWWWWWWWWWWK",
      ".KKKKKKKKKKKKKK.",
      "................",
      "................",
      "................",
      "................"
    ]
  },
  back_hub: {
    palette: { C: "#38bdf8", W: "#f8fafc", K: "#0f172a" },
    rows: [
      "................",
      "......KK........",
      ".....KCCK.......",
      "....KCCCK.......",
      "...KCCCCKKKKKK..",
      "..KCCCCCCCCCCCK.",
      ".KCCCCCCCCCCCCCK",
      "..KCCCCCKKKKKCCK",
      "...KCCCCK...KCCK",
      "....KCCCK...KCCK",
      ".....KCCK...KCCK",
      "......KK....KCCK",
      "............KKKK",
      "................",
      "................",
      "................"
    ]
  },
  comic_strip: {
    palette: { W: "#ffffff", Y: "#fef08a", C: "#bae6fd", P: "#fbcfe8", G: "#bbf7d0", K: "#1e293b" },
    rows: [
      "................",
      "KKKKKKKKKKKKKKKK",
      "KYYYKCCCKPPPKGGK",
      "KYYYKCCCKPPPKGGK",
      "KYYYKCCCKPPPKGGK",
      "KYYYKCCCKPPPKGGK",
      "KYYYKCCCKPPPKGGK",
      "KYYYKCCCKPPPKGGK",
      "KWWWKWWWKWWWKWWK",
      "KKKKKKKKKKKKKKKK",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................"
    ]
  },
  save_box: {
    palette: { B: "#60a5fa", D: "#1d4ed8", W: "#f8fafc", K: "#1e3a8a" },
    rows: [
      "................",
      ".KKKKKKKKKKKKKK.",
      "KBBBBBBBBBBBBBBK",
      "KDDDDDDDDDDDDDDK",
      ".KBBBBBBBBBBBBK.",
      ".KBBBBKKKKBBBBK.",
      ".KBBBKBWWBKBBBK.",
      ".KBBBBKKKKBBBBK.",
      ".KBBBBBBBBBBBBK.",
      ".KBBBBBBBBBBBBK.",
      ".KDDDDDDDDDDDDK.",
      "..KKKKKKKKKKKK..",
      "................",
      "................",
      "................",
      "................"
    ]
  }
};

export function drawPadletIconOnCanvas(canvas, name, scale = 1) {
  if (!canvas) return canvas;
  const spec = ICON_GRIDS[name] || ICON_GRIDS.pin_red;
  const px = Math.max(1, Math.round(scale));
  canvas.width = 16 * px;
  canvas.height = 16 * px;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < spec.rows.length; y += 1) {
    const row = spec.rows[y];
    for (let x = 0; x < row.length; x += 1) {
      const ch = row[x];
      if (ch === "." || !spec.palette[ch]) continue;
      ctx.fillStyle = spec.palette[ch];
      ctx.fillRect(x * px, y * px, px, px);
    }
  }
  return canvas;
}

export function createPadletIconCanvas(name, scale = 1, className = "padlet-pixel-icon") {
  const cvs = document.createElement("canvas");
  cvs.className = className;
  cvs.setAttribute("aria-hidden", "true");
  return drawPadletIconOnCanvas(cvs, name, scale);
}

/**
 * Renders a crisp 32-bit pixel sticky-note cosmetic preview onto a canvas
 * for Mega Shop cards, the Mega Shop Inspection Modal, and the Note Composer.
 */
export function renderNoteStylePreviewCanvas(styleId, canvas, { width = 160, height = 160 } = {}) {
  if (!canvas) return canvas;
  const w = canvas.width || width;
  const h = canvas.height || height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);

  const padX = Math.round(w * 0.14);
  const padY = Math.round(h * 0.16);
  const cw = w - padX * 2;
  const ch = h - padY * 2;

  // Drop shadow
  ctx.fillStyle = "rgba(15, 23, 42, 0.36)";
  ctx.fillRect(padX + 6, padY + 8, cw, ch);

  if (styleId === "pixel_notebook") {
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(padX, padY, cw, ch);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 3;
    ctx.strokeRect(padX, padY, cw, ch);

    // Blue ruled lines
    ctx.fillStyle = "#93c5fd";
    for (let y = padY + 26; y < padY + ch - 10; y += 14) {
      ctx.fillRect(padX + 4, y, cw - 8, 2);
    }
    // Red margin line
    ctx.fillStyle = "#f87171";
    ctx.fillRect(padX + 22, padY + 4, 2, ch - 8);
    // Binder holes
    ctx.fillStyle = "#1e293b";
    for (let y = padY + 22; y < padY + ch - 14; y += 26) {
      ctx.fillRect(padX + 8, y, 6, 6);
    }
  } else if (styleId === "rune_parchment") {
    ctx.fillStyle = "#edd59e";
    ctx.fillRect(padX, padY, cw, ch);
    ctx.fillStyle = "#d6b370";
    ctx.fillRect(padX, padY, cw, 10);
    ctx.fillRect(padX, padY + ch - 10, cw, 10);
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 4;
    ctx.strokeRect(padX, padY, cw, ch);
    // Brass corner rivets
    ctx.fillStyle = "#fbbf24";
    const corners = [
      [padX + 5, padY + 5],
      [padX + cw - 11, padY + 5],
      [padX + 5, padY + ch - 11],
      [padX + cw - 11, padY + ch - 11]
    ];
    for (const [cx, cy] of corners) {
      ctx.fillRect(cx, cy, 6, 6);
    }
    ctx.fillStyle = "#92400e";
    for (let y = padY + 34; y < padY + ch - 18; y += 16) {
      ctx.fillRect(padX + 16, y, cw - 32, 3);
    }
  } else if (styleId === "neon_arcade") {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(padX, padY, cw, ch);
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 4;
    ctx.strokeRect(padX, padY, cw, ch);
    ctx.strokeStyle = "#f43f5e";
    ctx.lineWidth = 2;
    ctx.strokeRect(padX + 5, padY + 5, cw - 10, ch - 10);
    // Top neon header bar
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(padX + 7, padY + 7, cw - 14, 16);
    ctx.fillStyle = "#22d3ee";
    ctx.fillRect(padX + 12, padY + 13, 24, 4);
    ctx.fillStyle = "#38bdf8";
    for (let y = padY + 38; y < padY + ch - 16; y += 15) {
      ctx.fillRect(padX + 16, y, cw - 36, 3);
    }
  } else if (styleId === "safari_grass") {
    ctx.fillStyle = "#ecfccb";
    ctx.fillRect(padX, padY, cw, ch);
    // Wooden header plank
    ctx.fillStyle = "#92400e";
    ctx.fillRect(padX, padY, cw, 20);
    ctx.fillStyle = "#b45309";
    ctx.fillRect(padX + 3, padY + 3, cw - 6, 14);
    // Pixel tall grass along bottom
    ctx.fillStyle = "#16a34a";
    for (let x = padX + 4; x < padX + cw - 8; x += 10) {
      ctx.fillRect(x, padY + ch - 16, 4, 14);
      ctx.fillRect(x + 4, padY + ch - 12, 4, 10);
    }
    ctx.strokeStyle = "#15803d";
    ctx.lineWidth = 3;
    ctx.strokeRect(padX, padY, cw, ch);
    ctx.fillStyle = "#365314";
    for (let y = padY + 36; y < padY + ch - 22; y += 15) {
      ctx.fillRect(padX + 14, y, cw - 28, 3);
    }
  } else if (styleId === "royal_scroll") {
    // Top & bottom golden scroll rods
    ctx.fillStyle = "#b45309";
    ctx.fillRect(padX - 6, padY - 4, cw + 12, 12);
    ctx.fillRect(padX - 6, padY + ch - 8, cw + 12, 12);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(padX - 4, padY - 2, cw + 8, 8);
    ctx.fillRect(padX - 4, padY + ch - 6, cw + 8, 8);

    ctx.fillStyle = "#fffbeb";
    ctx.fillRect(padX + 2, padY + 8, cw - 4, ch - 16);
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 3;
    ctx.strokeRect(padX + 2, padY + 8, cw - 4, ch - 16);

    // Crimson wax ribbon seal
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(padX + cw - 26, padY + ch - 24, 14, 14);
    ctx.fillStyle = "#fca5a5";
    ctx.fillRect(padX + cw - 23, padY + ch - 21, 6, 6);

    ctx.fillStyle = "#92400e";
    for (let y = padY + 30; y < padY + ch - 24; y += 15) {
      ctx.fillRect(padX + 14, y, cw - 34, 3);
    }
  } else {
    // Default pastel sticky note
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(padX, padY, cw, ch);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(padX, padY, cw, 18);
    ctx.strokeStyle = "#ca8a04";
    ctx.lineWidth = 3;
    ctx.strokeRect(padX, padY, cw, ch);
    ctx.fillStyle = "#713f12";
    for (let y = padY + 36; y < padY + ch - 16; y += 15) {
      ctx.fillRect(padX + 14, y, cw - 28, 3);
    }
  }

  // Draw pixel pushpin at top center
  const pinCvs = createPadletIconCanvas(styleId === "royal_scroll" ? "pin_gold" : "pin_red", 2);
  ctx.drawImage(pinCvs, Math.round(w / 2 - pinCvs.width / 2), Math.max(2, padY - 18));

  return canvas;
}

const _noteStyleUrlCache = new Map();

export function getNoteStyleDataUrl(styleId, size = 160) {
  const key = `${styleId}:${size}`;
  if (_noteStyleUrlCache.has(key)) return _noteStyleUrlCache.get(key);
  const cvs = document.createElement("canvas");
  cvs.width = size;
  cvs.height = size;
  renderNoteStylePreviewCanvas(styleId, cvs, { width: size, height: size });
  const url = cvs.toDataURL("image/png");
  _noteStyleUrlCache.set(key, url);
  return url;
}

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "have",
  "has",
  "had",
  "was",
  "were",
  "are",
  "you",
  "your",
  "they",
  "them",
  "their",
  "our",
  "into",
  "onto",
  "about",
  "there",
  "here",
  "when",
  "where",
  "what",
  "which",
  "who",
  "will",
  "would",
  "could",
  "should",
  "can",
  "not",
  "but",
  "because",
  "also",
  "then",
  "than",
  "some",
  "more",
  "most",
  "been",
  "being",
  "just",
  "like"
]);

const TIRED_SET = new Set(["good", "nice", "happy", "sad", "big", "small", "fun", "bad", "very"]);
const RICH_SET = new Set([
  "exciting",
  "delicious",
  "crowded",
  "cheerful",
  "enormous",
  "fascinating",
  "exhausted",
  "wonderful",
  "fantastic",
  "brilliant",
  "terrific",
  "delighted",
  "miserable",
  "gigantic",
  "tiny",
  "ancient",
  "peaceful",
  "colourful",
  "colorful",
  "generous",
  "courageous",
  "spectacular",
  "magnificent",
  "thrilled"
]);

export function computeWordCloudStats(posts = [], vocabList = []) {
  const counts = new Map();
  const vocabLowerSet = new Set((vocabList || []).map((v) => String(v || "").trim().toLowerCase()).filter(Boolean));
  const tiredCounts = new Map();
  const richCounts = new Map();
  let totalWords = 0;

  for (const post of posts) {
    if (!post || post.sealed || !post.body_text) continue;
    const words = String(post.body_text)
      .toLowerCase()
      .match(/\b[a-z]{3,}\b/g) || [];
    for (const w of words) {
      totalWords += 1;
      if (TIRED_SET.has(w)) {
        tiredCounts.set(w, (tiredCounts.get(w) || 0) + 1);
      }
      if (RICH_SET.has(w)) {
        richCounts.set(w, (richCounts.get(w) || 0) + 1);
      }
      if (STOPWORDS.has(w) && !TIRED_SET.has(w) && !vocabLowerSet.has(w)) continue;
      counts.set(w, (counts.get(w) || 0) + 1);
    }
  }

  const topWords = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 28)
    .map(([word, count]) => ({
      word,
      count,
      kind: vocabLowerSet.has(word)
        ? "vocab"
        : RICH_SET.has(word)
          ? "wizard"
          : TIRED_SET.has(word)
            ? "tired"
            : "normal"
    }));

  return {
    totalWords,
    uniqueWords: counts.size,
    topWords,
    tiredList: Array.from(tiredCounts.entries()).sort((a, b) => b[1] - a[1]),
    richList: Array.from(richCounts.entries()).sort((a, b) => b[1] - a[1])
  };
}

export function renderWordCloudCanvas(canvas, stats) {
  if (!canvas) return;
  const w = canvas.width || 300;
  const h = canvas.height || 210;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(56, 189, 248, 0.28)";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);

  const items = stats?.topWords || [];
  if (items.length === 0) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 13px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Words will appear here as students post notes.", w / 2, h / 2);
    return;
  }

  const maxCount = Math.max(1, items[0]?.count || 1);
  const placed = [];

  const overlaps = (box) =>
    placed.some(
      (p) =>
        box.x < p.x + p.w + 6 &&
        box.x + box.w + 6 > p.x &&
        box.y < p.y + p.h + 4 &&
        box.y + box.h + 4 > p.y
    );

  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  items.forEach((entry, idx) => {
    const ratio = entry.count / maxCount;
    const fontSize = Math.round(12 + ratio * 15);
    ctx.font = `900 ${fontSize}px Nunito, sans-serif`;
    const label = entry.count > 1 ? `${entry.word} (${entry.count})` : entry.word;
    const tw = Math.ceil(ctx.measureText(label).width);
    const th = fontSize + 4;

    let chosen = null;
    for (let step = 0; step < 140; step += 1) {
      const angle = idx * 1.7 + step * 0.45;
      const radius = step * 1.55;
      const x = Math.round(w / 2 + Math.cos(angle) * radius * 1.25 - tw / 2);
      const y = Math.round(h / 2 + Math.sin(angle) * radius * 0.85 - th / 2);
      if (x < 8 || y < 8 || x + tw > w - 8 || y + th > h - 8) continue;
      const box = { x, y, w: tw, h: th };
      if (!overlaps(box)) {
        chosen = box;
        break;
      }
    }
    if (!chosen) return;
    placed.push(chosen);

    if (entry.kind === "vocab") ctx.fillStyle = "#34d399";
    else if (entry.kind === "wizard") ctx.fillStyle = "#c084fc";
    else if (entry.kind === "tired") ctx.fillStyle = "#fb7185";
    else ctx.fillStyle = "#e2e8f0";

    ctx.fillText(label, chosen.x, chosen.y);
  });
}
