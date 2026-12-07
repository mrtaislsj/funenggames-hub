/**
 * AQUA-LINE SUNSET '88 — Question Bank & Difficulty Engine
 * 單元三：生命的延續 — 植物的繁殖與遺傳 (20題)
 *
 * Questions are organized into 4 progressive difficulty tiers (Easy -> Expert).
 * Within each tier, question order is randomized on every run, and the 4 choices
 * (A/B/C/D) are also randomized so students always engage with the concept.
 */

window.AquaLine = window.AquaLine || {};

(function (NS) {
  "use strict";

  const ROUTE_ZONES = [
    {
      id: "bridge_start",
      nameJp: "木更津 → 海ほたる",
      subJp: "アクアブリッジ・サンセット",
      badge: "ZONE 1 · 夕焼け橋",
      startQ: 0,
      endQ: 4,
      startKm: 0.0,
      endKm: 3.8,
      tunnelReverb: false
    },
    {
      id: "bridge_approach",
      nameJp: "海ほたるアプローチ",
      subJp: "東京湾サンセットクルーズ",
      badge: "ZONE 1 · 海ほたる目前",
      startQ: 5,
      endQ: 9,
      startKm: 3.8,
      endKm: 7.5,
      tunnelReverb: false
    },
    {
      id: "tunnel",
      nameJp: "海底トンネル",
      subJp: "アクアトンネル・水深60m",
      badge: "ZONE 2 · 海底トンネル",
      startQ: 10,
      endQ: 15,
      startKm: 7.5,
      endKm: 12.6,
      tunnelReverb: true
    },
    {
      id: "bayshore",
      nameJp: "首都高アプローチ",
      subJp: "羽田・レインボーブリッジ",
      badge: "ZONE 3 · 首都高湾岸",
      startQ: 16,
      endQ: 19,
      startKm: 12.6,
      endKm: 15.1,
      tunnelReverb: false
    }
  ];

  const DIFFICULTY_META = {
    1: { code: "LV.1", label: "初級 · SUNSET CRUISE", shortLabel: "初級", color: "#38f9d7" },
    2: { code: "LV.2", label: "中級 · BAY BREEZE", shortLabel: "中級", color: "#ffd166" },
    3: { code: "LV.3", label: "高級 · DEEP TUNNEL", shortLabel: "高級", color: "#ff7b54" },
    4: { code: "LV.4", label: "極速 · TOKYO FINAL", shortLabel: "極速", color: "#ff2e97" }
  };

  /**
   * Raw 20 questions ordered by difficulty tier (1 = Easy -> 4 = Hard/Expert).
   * Each option has { text, isCorrect } so choice shuffling is guaranteed accurate.
   */
  const RAW_QUESTIONS = [
    // =========================================================================
    // TIER 1: EASY (初級) — Direct recall & foundational plant facts (5 Qs)
    // =========================================================================
    {
      id: 1,
      difficulty: 1,
      prompt: "觀察課本中的例子，紫羅蘭主要可以透過哪一個部分來繁殖後代？",
      options: [
        { text: "種子", isCorrect: false },
        { text: "根", isCorrect: false },
        { text: "莖", isCorrect: false },
        { text: "葉", isCorrect: true }
      ],
      explanation: "紫羅蘭可以用葉片插在水中或泥土裏長出新植株，即利用「葉」來繁殖。"
    },
    {
      id: 2,
      difficulty: 1,
      prompt: "蒜頭和番薯都可以利用植物的哪一個部分來繁殖後代？",
      options: [
        { text: "花", isCorrect: false },
        { text: "莖", isCorrect: true },
        { text: "葉", isCorrect: false },
        { text: "果實", isCorrect: false }
      ],
      explanation: "蒜頭可用「莖」（鱗莖）繁殖，而番薯除了種子外，也可以用「莖」和「根」來繁殖，兩者皆可用「莖」繁殖。"
    },
    {
      id: 3,
      difficulty: 1,
      prompt: "有花植物在繁殖過程中，花粉會從花的哪一個部分傳到另一朵花的哪一個部分？",
      options: [
        { text: "從雌蕊傳到雄蕊", isCorrect: false },
        { text: "從雄蕊傳到雌蕊", isCorrect: true },
        { text: "從花瓣傳到子房", isCorrect: false },
        { text: "從子房傳到雄蕊", isCorrect: false }
      ],
      explanation: "傳播花粉是指花粉從一朵花的「雄蕊」傳到另一朵花的「雌蕊」的過程。"
    },
    {
      id: 4,
      difficulty: 1,
      prompt: "花朵完成傳播花粉並受粉後，花的哪一個部分會發育並結成果實？",
      options: [
        { text: "花瓣", isCorrect: false },
        { text: "雄蕊", isCorrect: false },
        { text: "子房", isCorrect: true },
        { text: "葉片", isCorrect: false }
      ],
      explanation: "花朵的「子房」受粉後，花的其他部分會凋謝，子房則會發育並結成果實，種子在果實內發育。"
    },
    {
      id: 16,
      difficulty: 1,
      prompt: "牽牛花親代有心形的葉子和紫色的花朵，它的後代通常會有甚麼特徵？",
      options: [
        { text: "圓形的葉子和橙色的花朵", isCorrect: false },
        { text: "心形的葉子和紫色的花朵", isCorrect: true },
        { text: "針狀的葉子和白色的花朵", isCorrect: false },
        { text: "心形的葉子和橙色的花朵", isCorrect: false }
      ],
      explanation: "牽牛花繁殖時會把基本特徵遺傳給後代，因此其後代的葉子同樣呈心形，花朵同樣是紫色的。"
    },

    // =========================================================================
    // TIER 2: NORMAL (中級) — Pollination & Seed Dispersal Modes (5 Qs)
    // =========================================================================
    {
      id: 6,
      difficulty: 2,
      prompt: "除了昆蟲和雀鳥外，粟米（玉米）主要依靠哪一種方法來傳播花粉？",
      options: [
        { text: "水力", isCorrect: false },
        { text: "風力", isCorrect: true },
        { text: "自力", isCorrect: false },
        { text: "人類人工授粉", isCorrect: false }
      ],
      explanation: "粟米的花朵不鮮豔也沒有花蜜，主要依靠「風力」把花粉吹散到其他花朵上。"
    },
    {
      id: 10,
      difficulty: 2,
      prompt: "蒲公英和木棉的種子都很輕，並帶有絨毛或棉絮，它們主要利用哪一種方法散播種子？",
      options: [
        { text: "風力散播", isCorrect: true },
        { text: "水力散播", isCorrect: false },
        { text: "自力散播", isCorrect: false },
        { text: "借助動物散播", isCorrect: false }
      ],
      explanation: "蒲公英和木棉的種子都很輕，並帶有絨毛或棉絮，能隨風飄到較遠的地方，屬於「風力散播」。"
    },
    {
      id: 11,
      difficulty: 2,
      prompt: "荷花和椰子通常生長在水邊或海邊，它們主要利用甚麼媒介散播種子？",
      options: [
        { text: "風力", isCorrect: false },
        { text: "水力", isCorrect: true },
        { text: "自力", isCorrect: false },
        { text: "動物", isCorrect: false }
      ],
      explanation: "荷花和椰子的果實或種子能浮在水面上，成熟後落入水中隨水漂走，屬於「水力散播」。"
    },
    {
      id: 12,
      difficulty: 2,
      prompt: "銀合歡的果實成熟乾燥後，豆莢會裂開並把種子自行彈出，這是哪一種散播方式？",
      options: [
        { text: "風力散播", isCorrect: false },
        { text: "水力散播", isCorrect: false },
        { text: "自力散播", isCorrect: true },
        { text: "借助動物散播", isCorrect: false }
      ],
      explanation: "銀合歡的豆莢成熟後會自動裂開，利用自身的彈力把種子彈出，屬於「自力散播」。"
    },
    {
      id: 13,
      difficulty: 2,
      prompt: "黐頭芒的果實表面長有鉤刺，容易附在動物的毛皮上被帶到遠處，這是利用哪種方法散播種子？",
      options: [
        { text: "風力散播", isCorrect: false },
        { text: "水力散播", isCorrect: false },
        { text: "自力散播", isCorrect: false },
        { text: "借助動物散播", isCorrect: true }
      ],
      explanation: "黐頭芒的果實表面有鉤刺，會鉤附在經過的動物毛皮上被帶走，屬於「借助動物散播」。"
    },

    // =========================================================================
    // TIER 3: HARD (高級) — Survival Strategies, Reasoning & Negatives (6 Qs)
    // =========================================================================
    {
      id: 5,
      difficulty: 3,
      prompt: "下列哪一項「不是」花朵吸引昆蟲或雀鳥前來傳播花粉的特徵？",
      options: [
        { text: "顏色鮮豔", isCorrect: false },
        { text: "有香味", isCorrect: false },
        { text: "有花蜜", isCorrect: false },
        { text: "體型細小且沒有氣味", isCorrect: true }
      ],
      explanation: "有香味、顏色鮮豔和有花蜜的花朵會吸引昆蟲或動物（如蝴蝶、蜂鳥）前來傳播花粉；體型較小或無氣味並不會吸引牠們。"
    },
    {
      id: 7,
      difficulty: 3,
      prompt: "火龍果、奇異果和木瓜透過甚麼方法來增加成功繁殖的機會？",
      options: [
        { text: "在每個果實內生產大量種子", isCorrect: true },
        { text: "每個果實只生產一顆巨大的種子", isCorrect: false },
        { text: "利用葉子直接長出新植物", isCorrect: false },
        { text: "把種子彈射到遠處", isCorrect: false }
      ],
      explanation: "火龍果、奇異果和木瓜的果實內都藏有大量種子，透過生產大量種子來增加成功繁殖的機會。"
    },
    {
      id: 8,
      difficulty: 3,
      prompt: "荔枝和芒果的果實裏只有一顆種子，它們怎樣增加後代的數量？",
      options: [
        { text: "依靠風力把種子吹到遠方", isCorrect: false },
        { text: "讓一顆種子萌發出多棵大樹", isCorrect: false },
        { text: "樹上結出很多果實", isCorrect: true },
        { text: "依靠根和莖大量繁殖", isCorrect: false }
      ],
      explanation: "雖然荔枝和芒果每個果實裏只有一顆種子，但這些果樹會結出很多果實，同樣能增加後代的數量。"
    },
    {
      id: 9,
      difficulty: 3,
      prompt: "植物把種子散播到其他地方，除了能增加繁殖的機會外，還有甚麼主要目的？",
      options: [
        { text: "吸引更多昆蟲前來採蜜", isCorrect: false },
        { text: "避免後代之間出現競爭", isCorrect: true },
        { text: "讓果實變得更加香甜", isCorrect: false },
        { text: "防止花朵過早凋謝", isCorrect: false }
      ],
      explanation: "植物把種子散播到其他地方，可以增加繁殖的機會，並避免後代集中生長在母株旁而出現爭奪陽光、水分和養分的競爭。"
    },
    {
      id: 14,
      difficulty: 3,
      prompt: "龍眼主要依靠動物來散播種子，是因為它的果實具備甚麼特徵？",
      options: [
        { text: "果實非常輕，能隨風飄浮", isCorrect: false },
        { text: "果實外殼堅硬防水，能浮在水面", isCorrect: false },
        { text: "果實香甜，吸引動物進食後把種子吐掉或排泄出來", isCorrect: true },
        { text: "果實成熟時會自動爆裂", isCorrect: false }
      ],
      explanation: "龍眼擁有香甜的果實，動物進食果實後會把堅硬的種子吐掉或隨糞便排泄出來，從而把種子散播到其他地方。"
    },
    {
      id: 15,
      difficulty: 3,
      prompt: "觀察黃槐樹和它的後代，我們可以發現它們在哪些特徵上非常相似？",
      options: [
        { text: "樹幹的高度和樹皮的厚薄", isCorrect: false },
        { text: "花瓣的顏色和葉子的形狀", isCorrect: true },
        { text: "根部的長度和種子的數量", isCorrect: false },
        { text: "開花的季節和果實的味道", isCorrect: false }
      ],
      explanation: "黃槐樹與其後代都有黃色的花瓣和相似形狀的葉子，說明植物會把花瓣顏色和葉子形狀等特徵遺傳給後代。"
    },

    // =========================================================================
    // TIER 4: EXPERT / BOSS (極速挑戰) — Synthesis, Inference & Sequencing (4 Qs)
    // =========================================================================
    {
      id: 17,
      difficulty: 4,
      prompt: "科學家比較「銀杏葉化石」和「現存的銀杏葉」，發現兩者的葉子形狀沒有分別。這說明了甚麼？",
      options: [
        { text: "銀杏樹不會開花結果", isCorrect: false },
        { text: "銀杏葉化石是近年才形成的", isCorrect: false },
        { text: "銀杏能把葉子的特徵世世代代地遺傳下去", isCorrect: true },
        { text: "銀杏主要依靠葉子來繁殖後代", isCorrect: false }
      ],
      explanation: "銀杏存在於地球已有二億九千萬年，現存銀杏葉與化石的葉子形狀沒有分別，證明銀杏能把葉子的特徵世世代代地遺傳下去。"
    },
    {
      id: 18,
      difficulty: 4,
      prompt: "下列哪一組植物的「繁殖或散播方式」配對是「不正確」的？",
      options: [
        { text: "番茄 — 利用種子繁殖", isCorrect: false },
        { text: "椰子 — 藉助水力散播種子", isCorrect: false },
        { text: "銀合歡 — 藉助風力散播種子", isCorrect: true },
        { text: "紫羅蘭 — 利用葉子繁殖", isCorrect: false }
      ],
      explanation: "「銀合歡 — 藉助風力散播種子」是不正確的。銀合歡是利用豆莢爆裂把種子彈出，屬於「自力散播」（而非風力散播）。"
    },
    {
      id: 19,
      difficulty: 4,
      prompt: "下列哪一項關於「有花植物生命周期」的先後次序是正確的？",
      options: [
        { text: "開花 → 傳播花粉 → 子房受粉 → 結成果實 → 種子散播 → 種子萌發", isCorrect: true },
        { text: "開花 → 子房受粉 → 傳播花粉 → 種子萌發 → 結成果實 → 種子散播", isCorrect: false },
        { text: "傳播花粉 → 開花 → 結成果實 → 子房受粉 → 種子散播 → 種子萌發", isCorrect: false },
        { text: "開花 → 傳播花粉 → 結成果實 → 子房受粉 → 種子萌發 → 種子散播", isCorrect: false }
      ],
      explanation: "有花植物長大後會先「開花」，接著「傳播花粉」，然後「子房受粉」並「結成果實」（內藏種子），之後透過不同媒介進行「種子散播」，最後「種子萌發」長成新植物。"
    },
    {
      id: 20,
      difficulty: 4,
      prompt: "關於植物的繁殖與遺傳，下列哪一項描述是「正確」的？",
      options: [
        { text: "所有植物都只能依靠種子來繁殖後代", isCorrect: false },
        { text: "植物繁殖時，所有的特徵都會完全一模一樣地遺傳給後代", isCorrect: false },
        { text: "很多植物會生產大量種子或果實，以增加成功繁殖的機會", isCorrect: true },
        { text: "動物吃掉果實時會把所有種子都消化掉，無法幫助散播種子", isCorrect: false }
      ],
      explanation: "很多植物會生產大量種子或果實，以增加成功繁殖的機會。（注意：部分植物可用根、莖、葉繁殖；親代只會把「部分」特徵遺傳給後代；而動物進食果實後把種子吐掉或排泄出來，有助散播種子。）"
    }
  ];

  function shuffleArray(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  /**
   * Builds a randomized 20-question session ordered strictly from Easy (1) -> Expert (4),
   * shuffling question order within each difficulty tier AND shuffling A/B/C/D options.
   */
  function buildSessionDeck() {
    const tiers = [1, 2, 3, 4];
    const deck = [];
    const laneLetters = ["A", "B", "C", "D"];

    tiers.forEach(function (tier) {
      const group = RAW_QUESTIONS.filter(function (q) {
        return q.difficulty === tier;
      });
      const shuffledGroup = shuffleArray(group);

      shuffledGroup.forEach(function (q) {
        const shuffledOptions = shuffleArray(q.options).map(function (opt, idx) {
          return {
            letter: laneLetters[idx],
            text: opt.text,
            isCorrect: opt.isCorrect
          };
        });
        const correctIndex = shuffledOptions.findIndex(function (o) {
          return o.isCorrect;
        });

        deck.push({
          id: q.id,
          difficulty: q.difficulty,
          diffMeta: DIFFICULTY_META[q.difficulty],
          prompt: q.prompt,
          options: shuffledOptions,
          correctIndex: correctIndex,
          correctLetter: laneLetters[correctIndex],
          explanation: q.explanation
        });
      });
    });

    return deck;
  }

  function getZoneForQuestion(qIndex) {
    for (let i = 0; i < ROUTE_ZONES.length; i++) {
      const z = ROUTE_ZONES[i];
      if (qIndex >= z.startQ && qIndex <= z.endQ) {
        return z;
      }
    }
    return ROUTE_ZONES[ROUTE_ZONES.length - 1];
  }

  NS.ROUTE_ZONES = ROUTE_ZONES;
  NS.DIFFICULTY_META = DIFFICULTY_META;
  NS.RAW_QUESTIONS = RAW_QUESTIONS;
  NS.buildSessionDeck = buildSessionDeck;
  NS.getZoneForQuestion = getZoneForQuestion;
})(window.AquaLine);
