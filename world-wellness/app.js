/* World Wellness Atlas — app.js
   Vanilla JS, no dependencies. Everything runs in the browser and is saved to localStorage only. */
"use strict";

const VERSION = "1.0";
const LANGS = ["en", "ko", "ja", "es"];

/* ------------------------------------------------------------------ */
/*  Practices (18) — 3 lineages × 6                                     */
/* ------------------------------------------------------------------ */
const PRACTICES = [
  {
    id: "yoga", cat: "popular", icon: "yoga", diff: 1, time: 15, tags: ["neck", "stress", "energy"], places: ["home", "gym"],
    name: { en: "Yoga", ko: "요가", ja: "ヨガ", es: "Yoga" },
    origin: { en: "India · c. 5th century BCE", ko: "인도 · 기원전 5세기 무렵", ja: "インド・紀元前5世紀頃", es: "India · s. V a. C." },
    principle: {
      en: "A centuries-old Indian discipline that links breath with held and flowing postures. Slow, controlled shapes build strength and flexibility while the breath keeps the nervous system calm.",
      ko: "호흡과 자세를 연결하는 인도의 오래된 수련법입니다. 천천히 버티고 흐르는 동작이 근력과 유연성을 기르고, 호흡이 신경계를 차분하게 지킵니다.",
      ja: "呼吸と姿勢をつなぐインド発祥の古い修練法です。ゆっくりと保つ動きや流れる動きが筋力と柔軟性を育て、呼吸が神経系を落ち着かせます。",
      es: "Una disciplina milenaria de la India que une la respiración con posturas sostenidas y en movimiento. Las formas lentas y controladas desarrollan fuerza y flexibilidad mientras la respiración calma el sistema nervioso."
    },
    benefits: {
      en: ["Eases chronic low-back pain and stiffness", "Improves balance, flexibility and body awareness", "Gentle breath-led practice lowers stress"],
      ko: ["만성 허리 통증과 뻐근함을 덜어 줍니다", "균형·유연성·몸의 감각을 키웁니다", "호흡에 맞춘 느린 동작이 스트레스를 낮춥니다"],
      ja: ["慢性の腰痛やこわばりをやわらげる", "バランス・柔軟性・身体感覚を高める", "呼吸に合わせたゆっくりした動きがストレスを下げる"],
      es: ["Alivia el dolor y la rigidez lumbar crónica", "Mejora el equilibrio, la flexibilidad y la conciencia corporal", "La práctica lenta guiada por la respiración reduce el estrés"]
    },
    equipment: { en: "Mat (or a towel on a carpet)", ko: "매트(없으면 수건)", ja: "マット（なければタオル）", es: "Esterilla (o una toalla)" },
    steps: {
      en: [{ t: "Seated breath", d: "Sit tall cross-legged, rest hands on knees and take five slow breaths through the nose." }, { t: "Cat–cow", d: "On all fours, alternate arching and rounding the spine with each inhale and exhale, eight rounds." }, { t: "Child's pose", d: "Knees apart, hips back to heels, arms reaching forward. Stay for ten easy breaths." }],
      ko: [{ t: "앉아서 호흡", d: "다리를 꼬고 바르게 앉아 무릎에 손을 얹고, 코로 천천히 다섯 번 숨을 쉽니다." }, { t: "고양이-소 자세", d: "네발 자세에서 숨을 들이쉴 때 등이 꺾이고 내쉴 때 둥글게 굽히기를 여덟 번 반복합니다." }, { t: "아이 자세", d: "무릎을 벌리고 엉덩이를 발뒤꿈치로 내린 뒤 두 팔을 앞으로 뻗어 열 번 숨을 쉽니다." }],
      ja: [{ t: "座って呼吸", d: "あぐらで背筋を伸ばし、膝に手を置いて鼻からゆっくり5回呼吸します。" }, { t: "キャット＆カウ", d: "四つん這いで、吸うとき背中を反らせ、吐くとき丸める動きを8回繰り返します。" }, { t: "チャイルドポーズ", d: "膝を開き、お尻をかかとに下ろして両腕を前に伸ばし、楽に10回呼吸します。" }],
      es: [{ t: "Respiración sentada", d: "Siéntate con la espalda recta, manos en las rodillas y haz cinco respiraciones lentas por la nariz." }, { t: "Gato–vaca", d: "A cuatro patas, alterna arquear y redondear la espalda con cada inhalación y exhalación, ocho veces." }, { t: "Postura del niño", d: "Rodillas separadas, cadera hacia los talones y brazos estirados. Permanece diez respiraciones tranquilas." }]
    },
    caution: {
      en: "Skip deep twists and inversions if you are pregnant or have an acute disc injury; stop if you feel sharp pain.",
      ko: "임신 중이거나 디스크 급성기가 있으면 깊은 비틀기와 거꾸로 자세는 피하세요. 날카로운 통증이 느껴지면 멈춥니다.",
      ja: "妊娠中や椎間板ヘルニアの急性期は、深いねじりや逆転のポーズを避けてください。鋭い痛みがあれば中止します。",
      es: "Evita giros profundos e inversiones si estás embarazada o tienes una lesión discal aguda; detente ante un dolor agudo."
    },
    evidence: ["wieland2022", "noetel2024"], studio: { type: "routine", work: 45, rest: 15, rounds: 3 }
  },
  {
    id: "pilates", cat: "popular", icon: "pilates", diff: 2, time: 15, tags: ["neck", "energy", "focus"], places: ["home", "gym"],
    name: { en: "Pilates", ko: "필라테스", ja: "ピラティス", es: "Pilates" },
    origin: { en: "Germany / UK · 1920s", ko: "독일·영국 · 1920년대", ja: "ドイツ／イギリス・1920年代", es: "Alemania / Reino Unido · años 1920" },
    principle: {
      en: "Joseph Pilates built a system of precise, low-impact moves that train the deep core, spine and breath control. Control and alignment matter more than the number of repetitions.",
      ko: "조셉 필라테스가 만든 정밀하고 충격 없는 동작 체계로, 깊은 코어와 척추, 호흡 조절을 훈련합니다. 반복 횟수보다 동작의 정확함과 정렬이 중요합니다.",
      ja: "ジョセフ・ピラティスが体系化した、正確で低衝撃な動きのトレーニングです。深いコア・背骨・呼吸のコントロールを鍛えます。回数よりも動きの質とアライメントが大切です。",
      es: "Joseph Pilates creó un sistema de movimientos precisos y de bajo impacto que entrena el core profundo, la columna y el control de la respiración. Importa más la calidad y la alineación que el número de repeticiones."
    },
    benefits: {
      en: ["Strengthens deep core and pelvic floor", "Improves posture and spinal support", "Builds controlled strength that helps prevent back pain"],
      ko: ["깊은 코어와 골반저근을 강화합니다", "자세와 척추 지지력을 개선합니다", "허리 통증 예방에 도움이 되는 조절된 근력을 기릅니다"],
      ja: ["深層のコアと骨盤底筋を鍛える", "姿勢と背骨の支えを改善する", "腰痛予防に役立つコントロールされた筋力をつくる"],
      es: ["Fortalece el core profundo y el suelo pélvico", "Mejora la postura y el soporte de la columna", "Desarrolla fuerza controlada que ayuda a prevenir el dolor lumbar"]
    },
    equipment: { en: "Mat; optional resistance band", ko: "매트, 있으면 저항 밴드", ja: "マット（あれば抵抗バンド）", es: "Esterilla; banda elástica opcional" },
    steps: {
      en: [{ t: "Imprint & breathe", d: "Lie on your back with knees bent and a neutral pelvis. Breathe wide into the ribs for five breaths." }, { t: "Dead bug", d: "Slowly extend one arm and the opposite leg while keeping the low back still. Five times each side." }, { t: "Short hundred", d: "Lift head and shoulders, arms by your sides. Pump the arms for ten breaths, then rest." }],
      ko: [{ t: "척추 안정시키기", d: "무릎을 굽히고 누워 골반을 중립에 둡니다. 갈비뼈로 넓게 숨을 쉬며 다섯 번 호흡합니다." }, { t: "데드 버그", d: "허리가 뜨지 않게 유지하며 한쪽 팔과 반대쪽 다리를 천천히 뻗습니다. 좌우 다섯 번씩." }, { t: "백(Hundred) 짧게", d: "머리와 어깨를 들고 팔을 몸 옆에 둡니다. 팔을 작게 흔들며 열 번 호흡한 뒤 쉽니다." }],
      ja: [{ t: "背骨を沈めて呼吸", d: "膝を曲げて仰向けになり、骨盤を中立に。肋骨の横に広く5回深呼吸します。" }, { t: "デッドバグ", d: "腰が浮かないように、片腕と反対の脚をゆっくり伸ばします。左右5回ずつ。" }, { t: "ハンドレッド（短縮）", d: "頭と肩を上げ、腕を体の横に。腕を小刻みに動かしながら10回呼吸し、休みます。" }],
      es: [{ t: "Impronta y respiración", d: "Túmbate con las rodillas dobladas y la pelvis neutra. Respira ampliamente hacia las costillas cinco veces." }, { t: "Bicho muerto", d: "Extiende despacio un brazo y la pierna opuesta sin mover la zona lumbar. Cinco veces por lado." }, { t: "Cien corto", d: "Eleva cabeza y hombros, brazos a los lados. Agita los brazos durante diez respiraciones y descansa." }]
    },
    caution: {
      en: "Keep the neck long rather than clenched; if you have osteoporosis of the spine, skip deep forward curls.",
      ko: "목에 힘을 주지 말고 길게 유지하세요. 척추 골다공증이 있으면 깊게 상체를 말아 올리는 동작은 피합니다.",
      ja: "首は力まず長く保ちます。背骨の骨粗しょう症がある場合は、深く上体を丸める動きを避けてください。",
      es: "Mantén el cuello largo y sin tensión; si tienes osteoporosis vertebral, evita los curls profundos hacia delante."
    },
    evidence: ["yamato2015", "noetel2024"], studio: { type: "routine", work: 40, rest: 20, rounds: 3 }
  },
  {
    id: "running", cat: "popular", icon: "running", diff: 2, time: 15, tags: ["energy", "stress", "sleep"], places: ["outdoor", "gym"],
    name: { en: "Running", ko: "러닝", ja: "ランニング", es: "Correr" },
    origin: { en: "Global · ancient", ko: "전 세계 · 고대부터", ja: "世界各地・古代から", es: "Global · desde la antigüedad" },
    principle: {
      en: "Running is the simplest aerobic engine: a repeating cycle of load and spring that raises the heart rate and trains the heart, lungs and bones. Short and easy beats long and punishing.",
      ko: "러닝은 가장 단순한 유산소 엔진입니다. 체중을 싣고 튕겨내는 반복이 심박수를 올리고 심장·폐·뼈를 단련합니다. 길고 힘든 것보다 짧고 편안한 달리기가 낫습니다.",
      ja: "ランニングは最もシンプルな有酸素のエンジンです。体重をかけて弾む繰り返しが心拍数を上げ、心臓・肺・骨を鍛えます。長くつらい練習より、短くて楽なランが効果的です。",
      es: "Correr es el motor aeróbico más simple: un ciclo repetido de carga y rebote que sube el pulso y entrena corazón, pulmones y huesos. Poco y suave funciona mejor que mucho y duro."
    },
    benefits: {
      en: ["Lowers the risk of early death and heart disease", "Lifts mood and clears mental stress", "Builds bone density and aerobic fitness"],
      ko: ["조기 사망과 심장병 위험을 낮춥니다", "기분을 끌어올리고 정신적 스트레스를 씻어 냅니다", "골밀도와 유산소 체력을 키웁니다"],
      ja: ["早死にや心臓病のリスクを下げる", "気分を高め、精神的なストレスを晴らす", "骨密度と有酸素体力を高める"],
      es: ["Reduce el riesgo de muerte prematura y de enfermedad cardiaca", "Mejora el ánimo y despeja el estrés mental", "Aumenta la densidad ósea y la forma aeróbica"]
    },
    equipment: { en: "Supportive running shoes", ko: "쿠션이 좋은 러닝화", ja: "クッション性のあるランニングシューズ", es: "Zapatillas de correr con buen amortiguación" },
    steps: {
      en: [{ t: "Walk five minutes", d: "Start with a brisk five-minute walk to warm the calves and ankles." }, { t: "Easy run", d: "Jog for two minutes at a pace where you could still hold a conversation." }, { t: "Walk & repeat", d: "Walk one minute, then repeat the easy run twice more. Cool down by walking." }],
      ko: [{ t: "5분 걷기", d: "종아리와 발목을 데우는 빠른 걸음으로 5분간 걸으며 시작합니다." }, { t: "편안한 달리기", d: "대화가 가능한 속도로 2분간 가볍게 뜁니다." }, { t: "걷기와 반복", d: "1분 걷고 다시 2분 달리기를 두 번 더 반복한 뒤 걸으며 마무리합니다." }],
      ja: [{ t: "5分歩く", d: "ふくらはぎと足首を温める速歩から5分間始めます。" }, { t: "楽なラン", d: "会話ができるペースで2分間ジョグします。" }, { t: "歩いて繰り返す", d: "1分歩いてから楽なランをあと2回繰り返し、歩いてクールダウンします。" }],
      es: [{ t: "Caminar cinco minutos", d: "Empieza con cinco minutos de caminata rápida para calentar gemelos y tobillos." }, { t: "Trote suave", d: "Trota dos minutos a un ritmo en el que todavía puedas hablar." }, { t: "Caminar y repetir", d: "Camina un minuto y repite el trote suave dos veces más. Termina caminando." }]
    },
    caution: {
      en: "Don't push through sharp knee, shin or ankle pain; beginners should add running minutes slowly over weeks.",
      ko: "무릎·정강이·발목의 날카로운 통증을 참고 달리지 마세요. 초보자는 주 단위로 달리는 시간을 조금씩 늘립니다.",
      ja: "膝・すね・足首の鋭い痛みは我慢せず、初心者は数週間かけて走る時間を少しずつ増やします。",
      es: "No aguantes dolor agudo en rodilla, espinilla o tobillo; quien empieza debe sumar minutos de carrera poco a poco."
    },
    evidence: ["lee2014", "pedisic2020", "noetel2024"], studio: { type: "routine", work: 60, rest: 60, rounds: 5 }
  },
  {
    id: "hiking", cat: "popular", icon: "hiking", diff: 2, time: 30, tags: ["stress", "energy", "sleep"], places: ["outdoor"],
    name: { en: "Hiking", ko: "등산", ja: "ハイキング", es: "Senderismo" },
    origin: { en: "Global · mountain cultures", ko: "전 세계 · 산악 문화", ja: "世界各地・山の文化", es: "Global · culturas de montaña" },
    principle: {
      en: "Walking on uneven natural terrain combines steady aerobic work with climbing, stepping and time in green space. The varying ground trains balance and ankles while the landscape settles the mind.",
      ko: "기복 있는 자연 지형을 걷는 것은 꾸준한 유산소 운동에 오르기, 계단 오르기, 녹색 공간에서의 시간을 더합니다. 울퉁불퉁한 바닥이 균형과 발목을 단련하고, 풍경이 마음을 가라앉힙니다.",
      ja: "起伏のある自然の地形を歩くことは、一定の有酸素運動に登り・段差・緑の中の時間を加えます。不規則な地面がバランスと足首を鍛え、景色が心を落ち着かせます。",
      es: "Caminar por terreno natural irregular combina trabajo aeróbico constante con ascensos, escalones y tiempo en espacios verdes. El suelo cambiante entrena el equilibrio y los tobillos mientras el paisaje calma la mente."
    },
    benefits: {
      en: ["Builds endurance and leg strength", "Reduces stress and rumination in nature", "Improves mood and sleep quality"],
      ko: ["지구력과 다리 근력을 기릅니다", "자연 속에서 스트레스와 반추를 줄입니다", "기분과 수면의 질을 높입니다"],
      ja: ["持久力と脚の筋力を育てる", "自然の中でストレスと反すうを減らす", "気分と睡眠の質を高める"],
      es: ["Desarrolla resistencia y fuerza en las piernas", "Reduce el estrés y la rumiación en la naturaleza", "Mejora el estado de ánimo y la calidad del sueño"]
    },
    equipment: { en: "Grippy shoes or boots, water, weather layer", ko: "접지력 좋은 신발, 물, 날씨에 맞는 겉옷", ja: "グリップの良い靴、水、天気に合う上着", es: "Calzado con agarre, agua y capa para el clima" },
    steps: {
      en: [{ t: "Plan a short loop", d: "Choose a trail of 20–30 minutes round trip with gentle elevation." }, { t: "Steady climb", d: "Walk at a pace that lets you talk in short sentences and swing your arms on the uphill." }, { t: "Mindful descent", d: "Slow down on the way down, step softly and notice the ground and the horizon." }],
      ko: [{ t: "짧은 코스 정하기", d: "왕복 20~30분, 경사가 완만한 둘레길을 고릅니다." }, { t: "일정한 속도로 오르기", d: "짧은 문장으로 대화할 수 있는 속도로 걷고, 오를 때 팔을 흔들어 줍니다." }, { t: "천천히 내려오기", d: "내려올 때는 속도를 줄이고 발을 부드럽게 디디며 바닥과 능선을 살핍니다." }],
      ja: [{ t: "短い周回コースを決める", d: "往復20〜30分、傾斜がゆるやかな道を選びます。" }, { t: "一定のペースで登る", d: "短い会話ができる速さで歩き、上りでは腕を振ります。" }, { t: "意識して下る", d: "下りはペースを落とし、足をやわらかく置いて地面と景色を眺めます。" }],
      es: [{ t: "Elige un circuito corto", d: "Busca un sendero de 20–30 minutos de ida y vuelta con desnivel suave." }, { t: "Subida constante", d: "Camina a un ritmo que te deje hablar en frases cortas y balancea los brazos al subir." }, { t: "Bajada consciente", d: "Baja más despacio, pisa con suavidad y observa el suelo y el horizonte." }]
    },
    caution: {
      en: "Check the weather and sunset time; turn back early if the trail is icy or the light is fading.",
      ko: "날씨와 일몰 시각을 확인하세요. 길이 얼었거나 빛이 흐려지면 일찍 돌아섭니다.",
      ja: "天気と日没時刻を確認し、道が凍っているときや暗くなってきたら早めに引き返します。",
      es: "Revisa el clima y la hora de puesta de sol; da la vuelta pronto si el sendero está helado o se va la luz."
    },
    evidence: ["peng2025", "sturm2012"], studio: { type: "routine", work: 120, rest: 30, rounds: 3 }
  },
  {
    id: "tennis", cat: "popular", icon: "tennis", diff: 3, time: 30, tags: ["energy", "focus", "stress"], places: ["outdoor", "gym"],
    name: { en: "Tennis", ko: "테니스", ja: "テニス", es: "Tenis" },
    origin: { en: "UK / France · 19th century", ko: "영국·프랑스 · 19세기", ja: "イギリス・フランス・19世紀", es: "Reino Unido / Francia · siglo XIX" },
    principle: {
      en: "A racket sport of short explosive rallies and quick decisions. It trains the heart, hand–eye coordination and reaction speed while asking you to focus only on the next ball.",
      ko: "짧고 폭발적인 랠리와 빠른 판단이 반복되는 라켓 스포츠입니다. 심장과 손-눈 협응, 반응 속도를 키우면서, 오직 다음 공에만 집중하게 합니다.",
      ja: "短く爆発的なラリーと素早い判断の繰り返しが特徴のラケットスポーツです。心臓、手と目の協応、反応速度を鍛えながら、次のボールだけに集中させてくれます。",
      es: "Un deporte de raqueta hecho de peloteos cortos y explosivos y decisiones rápidas. Entrena el corazón, la coordinación ojo–mano y la velocidad de reacción mientras te pide fijarte solo en la próxima pelota."
    },
    benefits: {
      en: ["Racket sports are linked to a longer life", "Sharpens reaction time and hand–eye coordination", "Releases tension and clears the mind"],
      ko: ["라켓 스포츠는 더 긴 수명과 연결됩니다", "반응 속도와 손-눈 협응력을 날카롭게 합니다", "긴장을 풀고 머리를 맑게 합니다"],
      ja: ["ラケットスポーツは長寿と関連する", "反応時間と手と目の協応を鋭くする", "緊張をほどき、頭をすっきりさせる"],
      es: ["Los deportes de raqueta se asocian con una vida más larga", "Agudiza los reflejos y la coordinación ojo–mano", "Libera tensión y despeja la mente"]
    },
    equipment: { en: "Racket, balls, court or a wall", ko: "라켓, 공, 코트 또는 벽", ja: "ラケット、ボール、コートまたは壁", es: "Raqueta, pelotas, pista o una pared" },
    steps: {
      en: [{ t: "Wall rally", d: "Stand three metres from a wall and hit gentle forehands, letting the ball bounce once." }, { t: "Footwork shuffle", d: "Side-shuffle left and right between two marks for thirty seconds, then rest." }, { t: "Serve rhythm", d: "Hit twenty gentle serves, focusing on tossing to the same spot, not on power." }],
      ko: [{ t: "벽치기 랠리", d: "벽에서 3미터 떨어져 공을 한 번 바운드시킨 뒤 부드러운 포핸드로 칩니다." }, { t: "풋워크 셔플", d: "두 표시 사이를 좌우로 30초간 옆걸음으로 오가고 쉽니다." }, { t: "서브 리듬", d: "힘보다는 같은 토스 지점에 집중하며 부드러운 서브를 스무 번 칩니다." }],
      ja: [{ t: "壁打ちラリー", d: "壁から3メートル離れ、ワンバウンドさせたボールをやさしいフォアハンドで打ちます。" }, { t: "フットワーク", d: "2つの目印の間を左右に30秒間サイドステップで往復し、休みます。" }, { t: "サーブのリズム", d: "力ではなく同じトス位置に集中して、やさしいサーブを20本打ちます。" }],
      es: [{ t: "Peloteo contra la pared", d: "Colócate a tres metros de una pared y golpea derechas suaves dejando que la pelota bote una vez." }, { t: "Desplazamiento lateral", d: "Muévete de lado entre dos marcas durante treinta segundos y descansa." }, { t: "Ritmo de saque", d: "Haz veinte saques suaves, concentrado en lanzar al mismo punto y no en la potencia." }]
    },
    caution: {
      en: "Warm up shoulders and wrists first; add playing time gradually to avoid tennis elbow.",
      ko: "어깨와 손목을 먼저 데우고, 테니스 엘보를 피하려면 경기 시간을 조금씩 늘리세요.",
      ja: "肩と手首を先に温め、テニス肘を防ぐためにプレー時間は少しずつ増やします。",
      es: "Calienta hombros y muñecas primero; aumenta el tiempo de juego poco a poco para evitar el codo de tenista."
    },
    evidence: ["oja2017", "noetel2024"], studio: { type: "routine", work: 45, rest: 30, rounds: 4 }
  },
  {
    id: "strength", cat: "popular", icon: "strength", diff: 2, time: 20, tags: ["energy", "focus"], places: ["gym", "home"],
    name: { en: "Strength training / Gym", ko: "헬스 · 근력운동", ja: "筋力トレーニング／ジム", es: "Fuerza / Gimnasio" },
    origin: { en: "Ancient / modern · global", ko: "고대부터 현대까지 · 전 세계", ja: "古代〜現代・世界各地", es: "Antigüedad / época moderna · global" },
    principle: {
      en: "Resistance training loads muscles against weights or body weight so they rebuild stronger. It is the most direct investment in muscle, bone density and metabolic health.",
      ko: "저항 훈련은 근육에 무게나 자기 체중을 실어 더 강하게 재건되도록 합니다. 근육, 골밀도, 대사 건강에 가장 직접적인 투자입니다.",
      ja: "レジスタンストレーニングは、ダンベルや自重で筋肉に負荷をかけてより強く作り直します。筋肉・骨密度・代謝の健康にもっとも直接的な投資です。",
      es: "El entrenamiento de resistencia carga los músculos con pesas o el propio peso para que se reconstruyan más fuertes. Es la inversión más directa en músculo, densidad ósea y salud metabólica."
    },
    benefits: {
      en: ["Builds muscle and strengthens bones", "Linked to lower risk of heart disease, diabetes and early death", "Improves energy and everyday function"],
      ko: ["근육을 키우고 뼈를 강화합니다", "심장병·당뇨·조기 사망 위험을 낮추는 것과 연결됩니다", "에너지와 일상 기능을 높입니다"],
      ja: ["筋肉を育て骨を強くする", "心臓病・糖尿病・早死にのリスク低下と関連する", "体力と日常の動きを改善する"],
      es: ["Desarrolla músculo y fortalece los huesos", "Se asocia con menor riesgo de enfermedad cardiaca, diabetes y muerte temprana", "Mejora la energía y la función diaria"]
    },
    equipment: { en: "Dumbbells, bands or gym machines", ko: "덤벨, 밴드 또는 헬스장 기구", ja: "ダンベル、バンド、またはジムのマシン", es: "Mancuernas, bandas o máquinas de gimnasio" },
    steps: {
      en: [{ t: "Five-minute warm-up", d: "March on the spot, circle shoulders and hips, and do ten bodyweight squats." }, { t: "Three big moves", d: "Squat, push (push-up or press) and pull (row) for two sets of ten controlled reps." }, { t: "Cool down", d: "Rest, breathe slowly and note what felt hard for next time." }],
      ko: [{ t: "5분 워밍업", d: "제자리 걷기, 어깨와 골반 돌리기, 맨몸 스쿼트 열 번으로 몸을 데웁니다." }, { t: "큰 동작 세 가지", d: "스쿼트, 밀기(푸시업 또는 프레스), 당기기(로우)를 조절된 자세로 10회씩 두 세트." }, { t: "정리 운동", d: "쉬며 천천히 호흡하고, 다음에 무엇이 힘들었는지 메모합니다." }],
      ja: [{ t: "5分ウォームアップ", d: "その場で足踏みし、肩と股関節を回し、自重スクワットを10回行います。" }, { t: "大きな3種目", d: "スクワット、押す（腕立て伏せやプレス）、引く（ロー）を丁寧に10回×2セット。" }, { t: "クールダウン", d: "休んでゆっくり呼吸し、次回のためにきつかった種目をメモします。" }],
      es: [{ t: "Cinco minutos de calentamiento", d: "Marcha en el sitio, gira hombros y caderas y haz diez sentadillas con el peso corporal." }, { t: "Tres movimientos grandes", d: "Sentadilla, empuje (flexión o press) y tirón (remo): dos series de diez repeticiones controladas." }, { t: "Enfriamiento", d: "Descansa, respira despacio y anota qué te costó para la próxima vez." }]
    },
    caution: {
      en: "Learn the technique before adding weight; stop if a joint gives sharp pain rather than muscle effort.",
      ko: "무게를 올리기 전에 자세를 먼저 익히세요. 근육 피로가 아니라 관절의 날카로운 통증이면 멈춥니다.",
      ja: "重さを増やす前にフォームを覚えましょう。筋肉の頑張りではなく関節の鋭い痛みがあれば中止します。",
      es: "Aprende la técnica antes de añadir peso; detente si una articulación duele de forma aguda en lugar de sentir esfuerzo muscular."
    },
    evidence: ["momma2022", "noetel2024"], studio: { type: "routine", work: 45, rest: 30, rounds: 4 }
  },

  /* ---------- Hidden & somatic gems (6) ---------- */
  {
    id: "alexander", cat: "somatic", icon: "alexander", diff: 1, time: 5, tags: ["neck", "focus", "stress"], places: ["home", "gym"],
    name: { en: "Alexander Technique", ko: "알렉산더 테크닉", ja: "アレクサンダー・テクニーク", es: "Técnica Alexander" },
    origin: { en: "UK / Australia · 1890s", ko: "영국·호주 · 1890년대", ja: "イギリス／オーストラリア・1890年代", es: "Reino Unido / Australia · años 1890" },
    principle: {
      en: "F. M. Alexander's method teaches you to notice and release habitual tension in the head, neck and spine. Rather than 'sitting straight', you practise a lighter head–neck relationship and let the spine lengthen naturally.",
      ko: "F. M. 알렉산더의 기법은 머리·목·척추에 배어 있는 습관적 긴장을 알아차리고 놓아 주도록 가르칩니다. '똑바로 앉기'가 아니라 머리와 목의 더 가벼운 관계를 연습하며 척추가 자연스럽게 길어지게 둡니다.",
      ja: "F・M・アレクサンダーの技法は、頭・首・背骨に染みついた緊張に気づき、手放すことを教えます。「背筋を伸ばす」のではなく、頭と首の軽い関係を練習し、背骨が自然に伸びるに任せます。",
      es: "El método de F. M. Alexander enseña a notar y soltar la tensión habitual en cabeza, cuello y espalda. En lugar de «sentarse recto», practicas una relación más ligera entre cabeza y cuello y dejas que la columna se alargue sola."
    },
    benefits: {
      en: ["Reduces chronic low-back and neck pain", "Improves posture with less effort", "Builds everyday movement awareness"],
      ko: ["만성 허리·목 통증을 줄입니다", "힘을 덜 들이고 자세를 개선합니다", "일상 속 움직임 감각을 키웁니다"],
      ja: ["慢性の腰痛や首の痛みをやわらげる", "少ない力で姿勢を整える", "日常の動きへの気づきを育てる"],
      es: ["Reduce el dolor lumbar y cervical crónico", "Mejora la postura con menos esfuerzo", "Desarrolla conciencia del movimiento cotidiano"]
    },
    equipment: { en: "None — a chair is enough", ko: "없음 — 의자 하나면 충분", ja: "なし — 椅子があれば十分", es: "Nada — basta una silla" },
    steps: {
      en: [{ t: "Pause", d: "Stand or sit still for ten seconds. Stop doing anything and notice how you are holding yourself." }, { t: "Head forward and up", d: "Think of the head floating forward and up from the top of the neck — don't pull or tuck the chin." }, { t: "Quiet repetition", d: "Return to the same gentle thought five times while breathing out, then walk a few steps." }],
      ko: [{ t: "멈추기", d: "10초간 서 있거나 앉아 아무것도 하지 않고, 몸을 어떻게 잡고 있는지 살핍니다." }, { t: "머리는 앞으로, 위로", d: "목 맨 위에서 머리가 앞으로 위로 떠오른다고 생각합니다. 턱을 당기거나 잡아당기지 않습니다." }, { t: "조용히 반복", d: "숨을 내쉴 때마다 같은 생각을 다섯 번 떠올린 뒤 몇 걸음 걸어 봅니다." }],
      ja: [{ t: "止まる", d: "10秒間、立つか座ったまま何もしません。自分をどう支えているかを観察します。" }, { t: "頭は前に、上へ", d: "首のてっぺんから頭が前上に浮かぶとイメージします。あごを引いたり引っ張ったりしません。" }, { t: "静かに繰り返す", d: "吐くたびに同じやさしい考えを5回思い出し、そのあと数歩歩きます。" }],
      es: [{ t: "Pausa", d: "De pie o sentado, quédate diez segundos quieto. Deja de hacer y observa cómo te sostienes." }, { t: "Cabeza adelante y arriba", d: "Piensa que la cabeza flota hacia delante y arriba desde lo alto del cuello, sin tirar ni meter la barbilla." }, { t: "Repetición serena", d: "Vuelve al mismo pensamiento suave cinco veces al exhalar y luego camina unos pasos." }]
    },
    caution: {
      en: "The work is about releasing, not stiffening or forcing; if you feel strain, stop and make the thought lighter.",
      ko: "굳게 세우거나 억지로 펴는 것이 아니라 놓아 주는 연습입니다. 힘이 느껴지면 멈추고 생각을 더 가볍게 합니다.",
      ja: "固くしたり無理に伸ばしたりせず、手放す練習です。力みを感じたら止まり、イメージを軽くします。",
      es: "El trabajo va de soltar, no de endurecer ni forzar; si sientes tensión, detente y haz el pensamiento más ligero."
    },
    evidence: ["little2008"], studio: { type: "routine", work: 60, rest: 20, rounds: 3 }
  },
  {
    id: "feldenkrais", cat: "somatic", icon: "feldenkrais", diff: 1, time: 10, tags: ["neck", "stress", "focus"], places: ["home", "gym"],
    name: { en: "Feldenkrais Method", ko: "펠든크라이스 메소드", ja: "フェルデンクライス・メソッド", es: "Método Feldenkrais" },
    origin: { en: "Israel · 1940s", ko: "이스라엘 · 1940년대", ja: "イスラエル・1940年代", es: "Israel · años 1940" },
    principle: {
      en: "Moshe Feldenkrais built a system of slow, curious movement experiments that retrain the nervous system. Moving with attention and ease, the brain finds new patterns instead of repeating old strain.",
      ko: "모셰 펠든크라이스는 신경계를 다시 훈련하는 느리고 호기심 어린 움직임 실험을 만들었습니다. 주의를 기울여 편안하게 움직이면 뇌는 오래된 긴장을 반복하는 대신 새로운 패턴을 찾습니다.",
      ja: "モシュ・フェルデンクライスが作った、ゆっくりとした好奇心あふれる動きの実験で神経系を再学習する体系です。注意と楽さをもって動くと、脳は古い緊張を繰り返す代わりに新しいパターンを見つけます。",
      es: "Moshe Feldenkrais creó un sistema de experimentos de movimiento lentos y curiosos que reeducan el sistema nervioso. Al moverse con atención y facilidad, el cerebro encuentra patrones nuevos en vez de repetir la vieja tensión."
    },
    benefits: {
      en: ["Eases persistent neck and back tension", "Improves coordination, balance and flexibility", "Sharpens body awareness and focus"],
      ko: ["오래가는 목·허리 긴장을 덜어 줍니다", "협응·균형·유연성을 개선합니다", "몸의 감각과 집중력을 날카롭게 합니다"],
      ja: ["長引く首や腰の緊張をやわらげる", "協調・バランス・柔軟性を高める", "身体感覚と集中力を鋭くする"],
      es: ["Alivia la tensión persistente de cuello y espalda", "Mejora la coordinación, el equilibrio y la flexibilidad", "Agudiza la conciencia corporal y la concentración"]
    },
    equipment: { en: "Mat or blanket on the floor", ko: "매트 또는 바닥에 깔 담요", ja: "マットまたは床に敷く毛布", es: "Esterilla o manta en el suelo" },
    steps: {
      en: [{ t: "Lie down & scan", d: "Lie on your back and notice where the body rests against the floor, without changing anything." }, { t: "Small pelvic tilt", d: "Gently tip the pelvis forward and back a few times, smaller than you think, resting between sets." }, { t: "Test & compare", d: "Stand up, turn your head left and right, and compare with how it felt at the start." }],
      ko: [{ t: "누워서 살피기", d: "바닥에 누워 아무것도 바꾸지 않고 몸이 바닥에 닿는 부분을 느껴 봅니다." }, { t: "작은 골반 기울이기", d: "골반을 앞뒤로 아주 작게 몇 번 기울이고, 세트 사이에 쉽니다." }, { t: "비교해 보기", d: "일어나서 고개를 좌우로 돌려 보고 처음 느낌과 비교합니다." }],
      ja: [{ t: "仰向けで観察", d: "仰向けになり、何も変えずに体が床に触れている場所を感じます。" }, { t: "小さな骨盤の傾き", d: "思うより小さく、骨盤を前後に数回ゆっくり傾け、セットの間に休みます。" }, { t: "試して比べる", d: "立ち上がり、首を左右に向けて始めの感覚と比べます。" }],
      es: [{ t: "Túmbate y explora", d: "Boca arriba, observa dónde descansa el cuerpo contra el suelo sin cambiar nada." }, { t: "Pequeña basculación de pelvis", d: "Inclina la pelvis adelante y atrás unas veces, más pequeño de lo que crees, descansando entre series." }, { t: "Prueba y compara", d: "Levántate, gira la cabeza a los lados y compara con la sensación inicial." }]
    },
    caution: {
      en: "Move smaller and slower than feels productive; pain is a signal to reduce the range, not to push.",
      ko: "효과가 있겠다 싶은 것보다 더 작고 천천히 움직이세요. 통증은 더 밀어붙이라는 신호가 아니라 범위를 줄이라는 신호입니다.",
      ja: "効果が出そうと感じるより小さくゆっくり動きます。痛みは範囲を狭める合図で、押し込む合図ではありません。",
      es: "Muévete más pequeño y lento de lo que parezca útil; el dolor indica reducir el rango, no empujar."
    },
    evidence: ["hillier2015"], studio: { type: "routine", work: 60, rest: 20, rounds: 4 }
  },
  {
    id: "taichi", cat: "somatic", icon: "taichi", diff: 1, time: 10, tags: ["neck", "stress", "energy"], places: ["home", "outdoor"],
    name: { en: "Tai Chi & Qigong", ko: "태극권 & 기공", ja: "太極拳＆気功", es: "Tai Chi y Qigong" },
    origin: { en: "China · centuries old", ko: "중국 · 수백 년", ja: "中国・数百年", es: "China · siglos de historia" },
    principle: {
      en: "Centuries-old Chinese practices that pair slow, continuous movement with deep, natural breathing. The weight shifts and flowing shapes build balance and calm at the same time.",
      ko: "느리고 끊김 없는 동작에 깊고 자연스러운 호흡을 짝지은 중국의 오래된 수련입니다. 체중 이동과 흐르는 동작이 균형과 평온을 동시에 길러 줍니다.",
      ja: "ゆるやかで途切れない動きに、深く自然な呼吸を組み合わせた中国の古い修練です。体重移動と流れるような動きが、バランスと穏やかさを同時に育てます。",
      es: "Prácticas chinas centenarias que combinan movimiento lento y continuo con respiración profunda y natural. Los cambios de peso y las formas fluidas desarrollan equilibrio y calma a la vez."
    },
    benefits: {
      en: ["Improves balance and reduces fall risk", "Eases chronic pain and stiffness", "Calms the mind and improves sleep"],
      ko: ["균형을 개선하고 낙상 위험을 줄입니다", "만성 통증과 뻐근함을 덜어 줍니다", "마음을 가라앉히고 수면을 돕습니다"],
      ja: ["バランスを改善し転倒リスクを減らす", "慢性的な痛みやこわばりをやわらげる", "心を落ち着かせ睡眠を助ける"],
      es: ["Mejora el equilibrio y reduce el riesgo de caídas", "Alivia el dolor y la rigidez crónicos", "Calma la mente y mejora el sueño"]
    },
    equipment: { en: "Comfortable clothes, flat ground", ko: "편한 옷, 평평한 바닥", ja: "動きやすい服、平らな地面", es: "Ropa cómoda, suelo plano" },
    steps: {
      en: [{ t: "Stand & breathe", d: "Feet shoulder-width, knees soft, arms relaxed. Breathe down into the belly for six slow breaths." }, { t: "Lift the arms", d: "Rise both arms slowly to chest height as you inhale, lower them as you exhale. Repeat eight times." }, { t: "Shift the weight", d: "Step left, shift the weight onto the left leg, then back to the right. Slow and smooth, ten times." }],
      ko: [{ t: "서서 호흡", d: "발을 어깨너비로 벌리고 무릎을 살짝 굽히고 팔을 편히 둡니다. 배로 깊게 여섯 번 천천히 호흡합니다." }, { t: "팔 들어 올리기", d: "숨을 들이쉴 때 두 팔을 가슴 높이까지 천천히 올리고, 내쉴 때 내립니다. 여덟 번 반복합니다." }, { t: "체중 옮기기", d: "왼발을 내디디고 왼쪽 다리로 체중을 옮겼다가 다시 오른쪽으로 돌아옵니다. 천천히 열 번." }],
      ja: [{ t: "立って呼吸", d: "足を肩幅に開き、膝をやわらかくし、腕は楽に。お腹まで深く6回ゆっくり呼吸します。" }, { t: "腕を上げ下げ", d: "吸うときに両腕を胸の高さまでゆっくり上げ、吐くときに下ろします。8回繰り返します。" }, { t: "体重移動", d: "左へ踏み出して左足に体重を移し、右へ戻ります。ゆっくり滑らかに10回。" }],
      es: [{ t: "De pie y respirar", d: "Pies a la anchura de los hombros, rodillas suaves, brazos relajados. Respira hacia el abdomen seis veces despacio." }, { t: "Subir los brazos", d: "Sube ambos brazos despacio hasta el pecho al inhalar y bájalos al exhalar. Ocho repeticiones." }, { t: "Cambiar el peso", d: "Da un paso a la izquierda, lleva el peso a esa pierna y vuelve a la derecha. Lento y fluido, diez veces." }]
    },
    caution: {
      en: "Keep knees slightly bent and never past the toes; if you feel dizzy, sit down and breathe normally.",
      ko: "무릎을 살짝 굽힌 채 발끝을 넘지 않게 하세요. 어지러우면 앉아서 평소대로 호흡합니다.",
      ja: "膝は軽く曲げ、つま先より前に出さないように。めまいがしたら座って普通に呼吸します。",
      es: "Mantén las rodillas algo flexionadas y sin pasar la punta del pie; si te marea, siéntate y respira normal."
    },
    evidence: ["wang2018", "lomasvega2017", "sun2026"], studio: { type: "routine", work: 60, rest: 30, rounds: 4 }
  },
  {
    id: "animalflow", cat: "somatic", icon: "animalflow", diff: 2, time: 5, tags: ["energy", "neck", "focus"], places: ["home", "gym"],
    name: { en: "Animal Flow", ko: "애니멀 플로우", ja: "アニマルフロー", es: "Animal Flow" },
    origin: { en: "USA · 2010s", ko: "미국 · 2010년대", ja: "アメリカ・2010年代", es: "EE. UU. · años 2010" },
    principle: {
      en: "Animal Flow turns bodyweight exercises into a continuous, ground-based flow of crawling, reaching and rotating. Moving on all fours builds wrist, shoulder and core strength while unlocking stiff hips and spine.",
      ko: "애니멀 플로우는 맨몸 운동을 기기, 뻗기, 회전이 이어지는 바닥 중심의 흐름으로 바꿉니다. 네발로 움직이며 손목·어깨·코어 힘을 기르고 굳은 고관절과 척추를 풉니다.",
      ja: "アニマルフローは自重運動を、這う・伸ばす・回るが連続する床中心の流れに変えます。四つ這いで動くことで手首・肩・体幹を鍛え、硬い股関節と背骨をほぐします。",
      es: "Animal Flow convierte ejercicios con el peso corporal en un flujo continuo en el suelo hecho de desplazamientos, alcances y rotaciones. Moverse a cuatro patas fortalece muñecas, hombros y core mientras libera caderas y columna rígidas."
    },
    benefits: {
      en: ["Improves whole-body mobility and core control", "Builds joint range and functional movement", "Trains coordination and body awareness"],
      ko: ["전신 가동성과 코어 조절을 개선합니다", "관절 가동 범위와 기능적 움직임을 키웁니다", "협응력과 몸의 감각을 훈련합니다"],
      ja: ["全身の可動性と体幹コントロールを高める", "関節の可動域と機能的な動きを育てる", "協調性と身体感覚を鍛える"],
      es: ["Mejora la movilidad global y el control del core", "Amplía el rango articular y el movimiento funcional", "Entrena coordinación y conciencia corporal"]
    },
    equipment: { en: "Mat; space to move on hands and knees", ko: "매트, 손과 무릎으로 움직일 공간", ja: "マット、手と膝で動けるスペース", es: "Esterilla; espacio para moverse a cuatro patas" },
    steps: {
      en: [{ t: "Wrist prep", d: "On hands and knees, rock gently forward and back, then turn the wrists left and right, ten times." }, { t: "Beast reach", d: "From hands and knees with knees off the ground, reach one hand forward and the opposite leg back. Alternate for ten reps." }, { t: "Crab reach", d: "Sit with hands behind and hips lifted. Reach one hand to the opposite shoulder, alternating for eight reps." }],
      ko: [{ t: "손목 준비", d: "네발 자세에서 몸을 앞뒤로 부드럽게 흔들고 손목을 좌우로 돌리기를 열 번 합니다." }, { t: "비스트 리치", d: "무릎을 띄운 네발 자세에서 한 손과 반대쪽 다리를 앞뒤로 뻗습니다. 좌우 열 번 반복." }, { t: "크랩 리치", d: "손을 뒤에 짚고 엉덩이를 든 자세에서 한 손을 반대쪽 어깨로 뻗습니다. 좌우 여덟 번." }],
      ja: [{ t: "手首の準備", d: "四つ這いで体を前後にやさしく揺らし、手首を左右に回す動きを10回行います。" }, { t: "ビーストリーチ", d: "膝を浮かせた四つ這いから、片手と反対の脚を前後に伸ばします。左右交互に10回。" }, { t: "クラブリーチ", d: "手を後ろについてお尻を上げ、片手を反対の肩へ伸ばします。左右交互に8回。" }],
      es: [{ t: "Preparar muñecas", d: "A cuatro patas, balancea suavemente adelante y atrás y gira las muñecas a ambos lados diez veces." }, { t: "Alcance de bestia", d: "Con las rodillas en el aire, extiende un brazo adelante y la pierna opuesta atrás. Alterna diez repeticiones." }, { t: "Alcance de cangrejo", d: "Sentado con manos detrás y cadera elevada, lleva una mano al hombro opuesto. Alterna ocho repeticiones." }]
    },
    caution: {
      en: "Keep wrists and shoulders pain-free; skip inverted holds or fast transitions if you are new to floor work.",
      ko: "손목과 어깨에 통증이 없게 하세요. 바닥 운동이 처음이면 거꾸로 버티기나 빠른 전환은 건너뜁니다.",
      ja: "手首と肩に痛みが出ないように。床運動が初めてなら、逆さの保持や速い切り替えは省きます。",
      es: "Mantén muñecas y hombros sin dolor; si eres nuevo en trabajo de suelo, evita los apoyos invertidos y las transiciones rápidas."
    },
    evidence: ["buxton2022", "savas2025"], studio: { type: "routine", work: 40, rest: 20, rounds: 4 }
  },
  {
    id: "nordic", cat: "somatic", icon: "nordic", diff: 1, time: 20, tags: ["energy", "stress"], places: ["outdoor"],
    name: { en: "Nordic Walking", ko: "노르딕 워킹", ja: "ノルディックウォーキング", es: "Marcha Nórdica" },
    origin: { en: "Finland · 1930s", ko: "핀란드 · 1930년대", ja: "フィンランド・1930年代", es: "Finlandia · años 1930" },
    principle: {
      en: "Nordic walking adds two light poles to an ordinary walk so the arms and upper back join the stride. The poles take load off the knees and turn a walk into a full-body aerobic workout.",
      ko: "노르딕 워킹은 평범한 걷기에 가벼운 두 폴대를 더해 팔과 등 상부가 보폭에 함께 참여하도록 합니다. 폴대가 무릎 부담을 덜어 주고 걷기를 전신 유산소 운동으로 바꿉니다.",
      ja: "ノルディックウォーキングは普通の歩行に軽い2本のポールを加え、腕と背上部も歩幅に参加させます。ポールが膝への負担を減らし、ウォーキングを全身の有酸素運動に変えます。",
      es: "La marcha nórdica añade dos bastones ligeros a un paseo normal para que brazos y espalda alta participen en el paso. Los bastones descargan las rodillas y convierten el paseo en un ejercicio aeróbico de cuerpo entero."
    },
    benefits: {
      en: ["Raises heart rate more than plain walking", "Engages arms, back and core while protecting joints", "Gentle, social and easy on the knees"],
      ko: ["그냥 걷기보다 심박수를 더 올립니다", "관절을 보호하면서 팔·등·코어를 씁니다", "부드럽고 사교적이며 무릎에 편합니다"],
      ja: ["普通の歩行より心拍数を上げる", "関節を守りながら腕・背中・体幹を使う", "やさしく、社交的で膝に負担が少ない"],
      es: ["Eleva más el pulso que caminar sin bastones", "Trabaja brazos, espalda y core protegiendo las articulaciones", "Suave, social y amable con las rodillas"]
    },
    equipment: { en: "Two adjustable walking poles", ko: "높이 조절이 되는 워킹 폴 두 개", ja: "長さ調整できるウォーキングポール2本", es: "Dos bastones ajustables" },
    steps: {
      en: [{ t: "Fit the poles", d: "Adjust the poles to elbow height and grip them loosely with the straps around your wrists." }, { t: "Walk & plant", d: "Step with opposite arm and leg, planting each pole behind you and pushing off, ten easy minutes." }, { t: "Lengthen the stride", d: "As you warm up, let the poles roll out a longer stride while keeping the shoulders relaxed." }],
      ko: [{ t: "폴대 맞추기", d: "팔꿈치 높이에 폴대를 맞추고, 스트랩을 손목에 걸고 가볍게 잡습니다." }, { t: "걷고 짚기", d: "반대쪽 팔과 다리로 걷고, 폴대를 몸 뒤쪽에 짚어 밀며 10분간 가볍게 걷습니다." }, { t: "보폭 늘리기", d: "몸이 데워지면 어깨를 편하게 둔 채 폴대를 이용해 보폭을 조금씩 늘립니다." }],
      ja: [{ t: "ポールを合わせる", d: "ポールを肘の高さに調整し、ストラップを手首に通して軽く握ります。" }, { t: "歩いて突く", d: "反対の腕と脚で歩き、ポールを体の後ろに突いて押しながら10分間楽に歩きます。" }, { t: "歩幅を広げる", d: "温まってきたら肩をリラックスさせたまま、ポールで歩幅を少しずつ広げます。" }],
      es: [{ t: "Ajustar los bastones", d: "Ajusta los bastones a la altura del codo y sujétalos sin apretar con las correas en las muñecas." }, { t: "Caminar y clavar", d: "Avanza con brazo y pierna opuestos, clavando cada bastón detrás y empujando, diez minutos suaves." }, { t: "Alargar el paso", d: "Al entrar en calor, deja que los bastones marquen un paso más largo con los hombros relajados." }]
    },
    caution: {
      en: "Start on flat, even ground; if your balance is poor, practise planting the poles slowly first.",
      ko: "평평하고 고른 바닥에서 시작하세요. 균형이 불안하면 폴대 짚는 동작부터 천천히 연습합니다.",
      ja: "平らで均一な地面から始めます。バランスに不安がある人は、ポールを突く動きからゆっくり練習しましょう。",
      es: "Empieza en terreno llano y regular; si tienes mal equilibrio, practica primero el clavado despacio."
    },
    evidence: ["wu2026", "noetel2024"], studio: { type: "routine", work: 90, rest: 30, rounds: 4 }
  },
  {
    id: "calisthenics", cat: "somatic", icon: "calisthenics", diff: 2, time: 10, tags: ["energy", "neck", "focus"], places: ["home", "gym"],
    name: { en: "Calisthenics & Barre", ko: "칼리스테닉스 & 바레", ja: "カリステニクス＆バレー", es: "Calistenia y Barre" },
    origin: { en: "Global / France · 1800s", ko: "전 세계·프랑스 · 1800년대", ja: "世界各地／フランス・1800年代", es: "Global / Francia · siglo XIX" },
    principle: {
      en: "Calisthenics builds strength using only body weight; barre borrows small, high-repetition ballet movements and isometric holds. Together they train the small stabilizing muscles that machines often miss.",
      ko: "칼리스테닉스는 자기 체중만으로 힘을 기르고, 바레는 발레의 작고 반복 많은 동작과 정지 자세를 빌려옵니다. 둘을 함께 하면 헬스 기구가 놓치기 쉬운 작은 안정근을 단련합니다.",
      ja: "カリステニクスは自重だけで筋力を作り、バレーは小さく回数の多いバレエの動きと等尺性の保持を取り入れます。組み合わせることで、マシンが見落としがちな小さな安定筋を鍛えます。",
      es: "La calistenia desarrolla fuerza solo con el peso corporal; el barre toma movimientos pequeños y repetidos del ballet y sostenes isométricos. Juntos entrenan los estabilizadores profundos que las máquinas suelen pasar por alto."
    },
    benefits: {
      en: ["Builds strength without equipment", "Targets deep hip, glute and core stabilizers", "Improves posture and control in everyday movement"],
      ko: ["장비 없이 근력을 기릅니다", "깊은 고관절·둔근·코어 안정근을 자극합니다", "일상 동작의 자세와 조절력을 높입니다"],
      ja: ["器具なしで筋力を作る", "深層の股関節・臀部・体幹の安定筋を刺激する", "日常動作の姿勢とコントロールを改善する"],
      es: ["Desarrolla fuerza sin equipamiento", "Trabaja estabilizadores profundos de cadera, glúteos y core", "Mejora la postura y el control en el movimiento diario"]
    },
    equipment: { en: "Floor, wall or a sturdy chair (barre substitute)", ko: "바닥, 벽 또는 튼튼한 의자(바레 대용)", ja: "床、壁、または丈夫な椅子（バーの代用）", es: "Suelo, pared o una silla firme (sustituto de barra)" },
    steps: {
      en: [{ t: "Wall squat hold", d: "Back against a wall, slide down to a comfortable half-squat. Hold for twenty seconds, twice." }, { t: "Calf raises", d: "Hold the back of a chair. Rise onto the balls of the feet ten times, slowly." }, { t: "Standing leg lift", d: "Hold the wall and lift one leg straight back and out to the side, eight times each, then switch." }],
      ko: [{ t: "벽 스쿼트 버티기", d: "등을 벽에 대고 편안한 반스쿼트 자세까지 내려가 20초 버티기를 두 번 합니다." }, { t: "뒤꿈치 들기", d: "의자 등받이를 잡고 발볼로 천천히 열 번 올라섰다 내려옵니다." }, { t: "서서 다리 들기", d: "벽을 잡고 한쪽 다리를 뒤로 곧게, 옆으로 곧게 각각 여덟 번 들고 반대쪽도 합니다." }],
      ja: [{ t: "壁スクワット", d: "背中を壁につけ、楽なハーフスクワットまで下がり20秒キープを2回。" }, { t: "かかと上げ", d: "椅子の背を持ち、足のボール部分でゆっくり10回かかとを上げ下げします。" }, { t: "立って脚上げ", d: "壁を持ち、片脚を真後ろと横へそれぞれ8回まっすぐ上げ、反対側も行います。" }],
      es: [{ t: "Sentadilla en pared", d: "Espalda contra la pared, baja a media sentadilla cómoda. Sostén veinte segundos, dos veces." }, { t: "Elevación de talones", d: "Sujeta el respaldo de una silla y sube sobre la punta de los pies diez veces, despacio." }, { t: "Elevación de pierna", d: "Apóyate en la pared y eleva una pierna recta atrás y al lado, ocho veces cada una, y cambia." }]
    },
    caution: {
      en: "Keep the standing knee soft, not locked; skip deep knee bends if you have knee or hip pain.",
      ko: "서 있는 무릎은 굳게 펴지 말고 살짝 굽힌 채 유지하세요. 무릎이나 고관절이 아프면 깊은 굽힘은 피합니다.",
      ja: "立っている膝は固く伸ばさず軽く曲げます。膝や股関節の痛みがある場合は深い曲げを避けます。",
      es: "Mantén la rodilla de apoyo suave, no bloqueada; evita flexiones profundas si te duelen rodilla o cadera."
    },
    evidence: ["kotarsky2018", "ljubojevic2026"], studio: { type: "routine", work: 40, rest: 20, rounds: 4 }
  },

  /* ---------- Mental health & breathwork (6) ---------- */
  {
    id: "box", cat: "mental", icon: "box", diff: 1, time: 3, tags: ["stress", "focus"], places: ["home", "gym", "outdoor"],
    name: { en: "Box Breathing 4-4-4-4", ko: "박스 호흡 4-4-4-4", ja: "ボックスブリージング 4-4-4-4", es: "Respiración de caja 4-4-4-4" },
    origin: { en: "USA / yogic tradition", ko: "미국 · 요가 전통", ja: "アメリカ／ヨガの伝統", es: "EE. UU. / tradición yógica" },
    principle: {
      en: "Breathe in for four counts, hold for four, out for four, hold for four. Equal, slow breathing with short pauses steadies the autonomic nervous system and gives racing attention a simple job.",
      ko: "4박자 들이쉬고, 4박자 멈추고, 4박자 내쉬고, 4박자 멈춥니다. 짧은 멈춤이 있는 고른 느린 호흡은 자율신경계를 안정시키고, 분주한 주의력에 단순한 할 일을 줍니다.",
      ja: "4カウント吸って、4カウント止めて、4カウント吐いて、4カウント止める。短い間を挟む均等でゆっくりした呼吸は自律神経を落ち着かせ、忙しい注意に単純な仕事を与えます。",
      es: "Inhala en cuatro tiempos, retén cuatro, exhala cuatro y retén cuatro. La respiración lenta y pareja con pausas breves estabiliza el sistema nervioso autónomo y le da una tarea simple a la atención acelerada."
    },
    benefits: {
      en: ["Calms the body within a few cycles", "Sharpens focus before a task or presentation", "Lifts mood and lowers arousal"],
      ko: ["몇 번의 주기만으로 몸을 진정시킵니다", "일이나 발표 전 집중력을 날카롭게 합니다", "기분을 끌어올리고 각성 수준을 낮춥니다"],
      ja: ["数サイクルで体を落ち着かせる", "仕事や発表の前に集中力を高める", "気分を持ち上げ覚醒を下げる"],
      es: ["Calma el cuerpo en unos pocos ciclos", "Agudiza la concentración antes de una tarea o presentación", "Mejora el ánimo y reduce la activación"]
    },
    equipment: { en: "None", ko: "없음", ja: "なし", es: "Nada" },
    steps: {
      en: [{ t: "Sit tall", d: "Sit comfortably with soft shoulders and breathe out fully once." }, { t: "Around the square", d: "Inhale 4 · hold 4 · exhale 4 · hold 4. Picture tracing the four sides of a square." }, { t: "Five rounds", d: "Repeat for five cycles (about 80 seconds), keeping the breath quiet and nose-led." }],
      ko: [{ t: "바르게 앉기", d: "어깨를 편하게 하고 앉아서 한 번 길게 숨을 내쉽니다." }, { t: "정사각형 돌기", d: "들이쉬기 4 · 멈춤 4 · 내쉬기 4 · 멈춤 4. 정사각형의 네 변을 그린다고 상상합니다." }, { t: "다섯 바퀴", d: "다섯 번 반복합니다(약 80초). 숨은 조용히, 코로 이끕니다." }],
      ja: [{ t: "背筋を伸ばして座る", d: "肩の力を抜いて楽に座り、一度大きく息を吐き切ります。" }, { t: "四角をなぞる", d: "吸う4・止める4・吐く4・止める4。正方形の四辺をなぞるイメージで。" }, { t: "5ラウンド", d: "5サイクル繰り返します（約80秒）。息は静かに、鼻から導きます。" }],
      es: [{ t: "Siéntate erguido", d: "Siéntate cómodo, con los hombros suaves, y exhala por completo una vez." }, { t: "Alrededor del cuadrado", d: "Inhala 4 · retén 4 · exhala 4 · retén 4. Imagina recorrer los cuatro lados de un cuadrado." }, { t: "Cinco rondas", d: "Repite cinco ciclos (unos 80 segundos), con la respiración tranquila y nasal." }]
    },
    caution: {
      en: "Skip long breath-holds if you are pregnant or have uncontrolled high blood pressure; return to normal breathing if you feel light-headed.",
      ko: "임신 중이거나 조절되지 않는 고혈압이 있으면 긴 호흡 멈춤은 피하세요. 어지러우면 평소 호흡으로 돌아갑니다.",
      ja: "妊娠中やコントロールされていない高血圧がある場合は、長い息止めを避けてください。ふらついたら普通の呼吸に戻ります。",
      es: "Evita las retenciones largas si estás embarazada o tienes hipertensión no controlada; vuelve a respirar normal si te mareas."
    },
    evidence: ["balban2023", "dujawara2026", "laborde2022"], studio: { type: "breath", pattern: "box" }
  },
  {
    id: "b478", cat: "mental", icon: "b478", diff: 1, time: 5, tags: ["sleep", "stress"], places: ["home", "gym", "outdoor"],
    name: { en: "4-7-8 Breathing", ko: "4-7-8 호흡", ja: "4-7-8呼吸法", es: "Respiración 4-7-8" },
    origin: { en: "USA / India · yoga tradition", ko: "미국 · 인도 요가 전통", ja: "アメリカ／インドのヨガ伝統", es: "EE. UU. / tradición yógica de India" },
    principle: {
      en: "Inhale through the nose for four counts, hold for seven, then exhale slowly through the mouth for eight. The long exhale is the active ingredient: it slows the heartbeat and signals safety.",
      ko: "코로 4박자 들이쉬고, 7박자 멈추고, 입으로 8박자 천천히 내쉽니다. 긴 날숨이 핵심입니다. 심장 박동을 늦추고 몸에 안전하다는 신호를 보냅니다.",
      ja: "鼻から4カウント吸い、7カウント止め、口から8カウントゆっくり吐きます。長い吐き出しが主役で、心拍を落とし、体に安全だという合図を送ります。",
      es: "Inhala por la nariz cuatro tiempos, retén siete y exhala despacio por la boca ocho. La exhalación larga es la clave: frena el pulso y le indica al cuerpo que está a salvo."
    },
    benefits: {
      en: ["Helps you fall asleep faster", "Eases acute anxiety and tension", "Lengthens the exhale to calm the heart"],
      ko: ["더 빨리 잠들도록 돕습니다", "급성 불안과 긴장을 가라앉힙니다", "날숨을 길게 해 심장을 진정시킵니다"],
      ja: ["早く眠りにつくのを助ける", "急性の不安や緊張をやわらげる", "長い吐き出しで心臓を落ち着かせる"],
      es: ["Ayuda a dormirse más rápido", "Alivia la ansiedad y la tensión agudas", "Alarga la exhalación para calmar el corazón"]
    },
    equipment: { en: "None", ko: "없음", ja: "なし", es: "Nada" },
    steps: {
      en: [{ t: "Empty the lungs", d: "Sit or lie down, rest the tongue behind the top front teeth and breathe out fully." }, { t: "4-7-8", d: "Inhale quietly through the nose for 4, hold for 7, exhale through the mouth for 8." }, { t: "Four rounds", d: "Repeat four times, then breathe normally. At bedtime, do two sets." }],
      ko: [{ t: "폐 비우기", d: "앉거나 누워 혀끝을 윗니 뒤에 두고 숨을 완전히 내쉽니다." }, { t: "4-7-8", d: "코로 조용히 4박자 들이쉬고, 7박자 멈추고, 입으로 8박자 내쉽니다." }, { t: "네 바퀴", d: "네 번 반복한 뒤 평소대로 호흡합니다. 자기 전에는 두 세트를 합니다." }],
      ja: [{ t: "肺を空に", d: "座るか横になり、舌先を上の前歯の裏に置いて息を吐き切ります。" }, { t: "4-7-8", d: "鼻から静かに4カウント吸い、7カウント止め、口から8カウント吐きます。" }, { t: "4ラウンド", d: "4回繰り返してから普通に呼吸します。寝る前は2セット行います。" }],
      es: [{ t: "Vaciar los pulmones", d: "Sentado o tumbado, apoya la lengua detrás de los dientes superiores y exhala por completo." }, { t: "4-7-8", d: "Inhala en silencio por la nariz 4, retén 7, exhala por la boca 8." }, { t: "Cuatro rondas", d: "Repite cuatro veces y respira normal. Al acostarte, haz dos series." }]
    },
    caution: {
      en: "Don't force the holds and skip it if you are pregnant or have low blood pressure; count comfortably rather than exactly.",
      ko: "멈춤을 억지로 하지 말고, 임신 중이거나 저혈압이면 피하세요. 정확한 숫자보다 편하게 세면 됩니다.",
      ja: "止める時間は無理せず、妊娠中や低血圧の方は避けてください。正確な数より楽に数えましょう。",
      es: "No fuerces las retenciones y evítalo si estás embarazada o tienes presión baja; cuenta de forma cómoda, no exacta."
    },
    evidence: ["avcik2026", "laborde2022", "lehrer2014"], studio: { type: "breath", pattern: "b478" }
  },
  {
    id: "nidra", cat: "mental", icon: "nidra", diff: 1, time: 15, tags: ["sleep", "stress"], places: ["home"],
    name: { en: "Yoga Nidra", ko: "요가 니드라", ja: "ヨガニドラ", es: "Yoga Nidra" },
    origin: { en: "India · yogic tradition", ko: "인도 · 요가 전통", ja: "インド・ヨガの伝統", es: "India · tradición yógica" },
    principle: {
      en: "A guided 'yogic sleep' where you lie still and follow a voice through body awareness, breath and opposites. The body rests deeply while the mind stays lightly awake, which is why it is used for sleep and recovery.",
      ko: "안내에 따라 가만히 누워 몸의 감각, 호흡, 대립되는 감정을 따라가는 '요가의 잠'입니다. 몸은 깊이 쉬면서 마음은 가볍게 깨어 있어, 수면과 회복에 쓰입니다.",
      ja: "静かに横になり、声の案内で体の感覚・呼吸・対極のイメージをたどる「ヨガの眠り」です。体は深く休み、心は軽く目覚めたまま。だから睡眠と回復に用いられます。",
      es: "Un «sueño yógico» guiado: te tumbas quieto y sigues una voz por la conciencia corporal, la respiración y los opuestos. El cuerpo descansa a fondo mientras la mente permanece ligeramente despierta; por eso se usa para dormir y recuperarse."
    },
    benefits: {
      en: ["Improves sleep quality and ease of falling asleep", "Reduces stress and psychological distress", "Restores energy without a long nap"],
      ko: ["수면의 질과 잠드는 편안함을 높입니다", "스트레스와 심리적 고통을 줄입니다", "긴 낮잠 없이 기운을 되살립니다"],
      ja: ["睡眠の質と寝つきの良さを高める", "ストレスと心理的な苦痛を減らす", "長い昼寝なしで気力を回復する"],
      es: ["Mejora la calidad del sueño y la facilidad para dormirse", "Reduce el estrés y el malestar psicológico", "Recupera energía sin una siesta larga"]
    },
    equipment: { en: "Mat or bed, light blanket, optional audio guide", ko: "매트 또는 침대, 얇은 담요, 있으면 오디오 안내", ja: "マットかベッド、薄い毛布、あれば音声ガイド", es: "Esterilla o cama, manta ligera, guía de audio opcional" },
    steps: {
      en: [{ t: "Lie down", d: "Lie on your back, palms up, feet slightly apart. Cover yourself and keep the room dim." }, { t: "Body rotation", d: "Mentally touch each part of the body in turn — right hand, shoulder, face — without moving." }, { t: "Breath & rest", d: "Follow the breath for a few minutes, then rest in stillness before sitting up slowly." }],
      ko: [{ t: "눕기", d: "손바닥을 위로, 발을 살짝 벌려 누웁니다. 담요를 덮고 방을 어둡게 합니다." }, { t: "몸 훑기", d: "오른손, 어깨, 얼굴 순서로 몸의 각 부분을 움직이지 않고 마음으로 스쳐 갑니다." }, { t: "호흡과 쉼", d: "몇 분간 호흡을 따라가다 고요함에 머문 뒤 천천히 일어납니다." }],
      ja: [{ t: "横になる", d: "手のひらを上に、足を少し開いて仰向けになります。毛布をかけ、部屋を暗くします。" }, { t: "体の回転", d: "右手、肩、顔の順に、動かさずに体の各部分を心で順番に訪れます。" }, { t: "呼吸と休息", d: "数分間呼吸に寄り添い、静けさの中で休んでからゆっくり起き上がります。" }],
      es: [{ t: "Tumbarse", d: "Boca arriba, palmas hacia arriba y pies algo separados. Cúbrete y deja la habitación en penumbra." }, { t: "Rotación corporal", d: "Recorre mentalmente cada parte del cuerpo —mano derecha, hombro, cara— sin moverte." }, { t: "Respirar y descansar", d: "Sigue la respiración unos minutos y quédate en quietud antes de incorporarte despacio." }]
    },
    caution: {
      en: "Don't drive right after a deep session; if you have a trauma history, begin with a short guided practice.",
      ko: "깊게 쉰 직후에는 운전하지 마세요. 트라우마 경험이 있다면 짧은 안내 버전부터 시작합니다.",
      ja: "深く休んだ直後は運転を避けてください。トラウマの経験がある方は短いガイド版から始めます。",
      es: "No conduzcas justo después de una sesión profunda; si tienes antecedentes de trauma, empieza con una práctica guiada breve."
    },
    evidence: ["jain2026", "baruah2026"], studio: { type: "breath", pattern: "resonance" }
  },
  {
    id: "forest", cat: "mental", icon: "forest", diff: 1, time: 20, tags: ["stress", "sleep", "focus"], places: ["outdoor"],
    name: { en: "Shinrin-yoku / Forest Bathing", ko: "산림욕 (신린요쿠)", ja: "森林浴（しんりんよく）", es: "Shinrin-yoku / Baño de bosque" },
    origin: { en: "Japan · 1980s", ko: "일본 · 1980년대", ja: "日本・1980年代", es: "Japón · años 1980" },
    principle: {
      en: "Shinrin-yoku, Japan's practice of 'taking in the forest atmosphere', is slow, unhurried walking among trees with the senses open. It lowers stress hormones and shifts the nervous system from alarm to restoration.",
      ko: "산림욕은 일본의 '숲의 공기를 마시는' 수련으로, 감각을 열고 숲길을 천천히 서두르지 않고 걷는 것입니다. 스트레스 호르몬을 낮추고 신경계를 긴장에서 회복으로 전환합니다.",
      ja: "森林浴は「森の空気を吸い込む」日本生まれの習慣で、感覚を開いて森の中をゆっくり歩くことです。ストレスホルモンを下げ、神経系を警戒から回復へ切り替えます。",
      es: "El shinrin-yoku, la práctica japonesa de «absorber la atmósfera del bosque», es caminar sin prisa entre árboles con los sentidos abiertos. Baja las hormonas del estrés y pasa el sistema nervioso de la alerta a la recuperación."
    },
    benefits: {
      en: ["Lowers cortisol and blood pressure", "Improves mood and reduces anxiety", "Restores attention and sleep quality"],
      ko: ["코르티솔과 혈압을 낮춥니다", "기분을 높이고 불안을 줄입니다", "주의력과 수면의 질을 회복시킵니다"],
      ja: ["コルチゾールと血圧を下げる", "気分を高め不安を減らす", "注意力と睡眠の質を回復させる"],
      es: ["Reduce el cortisol y la presión arterial", "Mejora el ánimo y reduce la ansiedad", "Restaura la atención y la calidad del sueño"]
    },
    equipment: { en: "Comfortable shoes, weather-appropriate layers", ko: "편한 신발, 날씨에 맞는 옷", ja: "歩きやすい靴、天候に合う服", es: "Calzado cómodo y ropa adecuada al clima" },
    steps: {
      en: [{ t: "Find a green space", d: "Choose a park or wooded path; turn the phone to silent and leave notifications behind." }, { t: "Slow the pace", d: "Walk at half your normal speed for ten minutes, noticing sounds, smells and light through leaves." }, { t: "Sit & breathe", d: "Sit by a tree for five minutes, breathing slowly and letting the view rest your eyes." }],
      ko: [{ t: "녹지 찾기", d: "공원이나 숲길을 고르고, 휴대폰을 무음으로 하고 알림을 잠시 멀리합니다." }, { t: "속도 늦추기", d: "평소의 절반 속도로 10분간 걸으며 소리, 냄새, 나뭇잎 사이 빛을 느낍니다." }, { t: "앉아서 호흡", d: "나무 곁에 5분간 앉아 천천히 호흡하고, 눈이 풍경을 쉬게 합니다." }],
      ja: [{ t: "緑の場所を見つける", d: "公園や森の小道を選び、スマホをマナーモードにして通知から離れます。" }, { t: "ペースを落とす", d: "普段の半分の速さで10分歩き、音・匂い・木漏れ日を感じます。" }, { t: "座って呼吸", d: "木のそばに5分座り、ゆっくり呼吸して目を景色に休ませます。" }],
      es: [{ t: "Encuentra un espacio verde", d: "Elige un parque o sendero; pon el móvil en silencio y deja las notificaciones atrás." }, { t: "Baja el ritmo", d: "Camina a la mitad de tu velocidad normal durante diez minutos, notando sonidos, aromas y luz entre las hojas." }, { t: "Siéntate y respira", d: "Siéntate junto a un árbol cinco minutos, respirando despacio y dejando que la vista descanse." }]
    },
    caution: {
      en: "Stay on marked paths and dress for the weather; check for ticks and take the usual outdoor precautions.",
      ko: "표시된 길을 벗어나지 말고 날씨에 맞게 입으세요. 진드기를 확인하는 등 야외 안전 수칙을 지킵니다.",
      ja: "決められた道を外れず、天気に合う服装を。ダニの確認など屋外の基本の注意を守ります。",
      es: "No salgas de los senderos señalizados y vístete según el clima; revisa garrapatas y toma las precauciones habituales al aire libre."
    },
    evidence: ["kotera2020", "park2010"], studio: { type: "routine", work: 180, rest: 30, rounds: 3 }
  },
  {
    id: "bodyscan", cat: "mental", icon: "bodyscan", diff: 1, time: 10, tags: ["stress", "sleep", "focus"], places: ["home", "outdoor"],
    name: { en: "MBSR Body Scan", ko: "마음챙김 바디 스캔 (MBSR)", ja: "マインドフル・ボディスキャン（MBSR）", es: "Escaneo corporal MBSR" },
    origin: { en: "USA / Buddhist tradition · 1979", ko: "미국 · 불교 전통 · 1979년", ja: "アメリカ／仏教の伝統・1979年", es: "EE. UU. / tradición budista · 1979" },
    principle: {
      en: "The body scan is a core MBSR practice: move attention slowly from feet to head, noticing sensations without trying to change them. It trains attention to return from worry to the body in front of you.",
      ko: "바디 스캔은 MBSR의 핵심 수련입니다. 발에서 머리까지 주의를 천천히 옮기며 감각을 바꾸려 하지 않고 알아차립니다. 걱정에서 벗어나 지금 눈앞의 몸으로 주의를 돌리는 훈련입니다.",
      ja: "ボディスキャンはMBSRの中心的な実践です。足から頭へ注意をゆっくり移し、変えようとせずに感覚に気づきます。心配から離れ、目の前の体へ注意を戻す訓練です。",
      es: "El escaneo corporal es una práctica central del MBSR: lleva la atención despacio de los pies a la cabeza, notando sensaciones sin intentar cambiarlas. Entrena la atención para volver de la preocupación al cuerpo que tienes delante."
    },
    benefits: {
      en: ["Lowers stress and anxiety", "Sharpens attention and working memory", "Improves sleep and body awareness"],
      ko: ["스트레스와 불안을 낮춥니다", "주의력과 작업 기억을 날카롭게 합니다", "수면과 몸의 감각을 개선합니다"],
      ja: ["ストレスと不安を下げる", "注意力とワーキングメモリを鋭くする", "睡眠と身体感覚を改善する"],
      es: ["Reduce el estrés y la ansiedad", "Agudiza la atención y la memoria de trabajo", "Mejora el sueño y la conciencia corporal"]
    },
    equipment: { en: "Mat, blanket, quiet space", ko: "매트, 담요, 조용한 공간", ja: "マット、毛布、静かな場所", es: "Esterilla, manta, espacio tranquilo" },
    steps: {
      en: [{ t: "Settle", d: "Lie on your back, arms by your sides, and take three slow breaths." }, { t: "Feet → legs", d: "Guide attention to the soles of the feet, then calves and thighs, noticing heat, weight or tingling." }, { t: "Torso → head", d: "Continue through hips, belly, chest, arms, neck and face for the rest of the time." }],
      ko: [{ t: "자리 잡기", d: "팔을 몸 옆에 두고 누워 천천히 세 번 호흡합니다." }, { t: "발 → 다리", d: "발바닥에 주의를 보낸 뒤 종아리와 허벅지로 옮기며 온기, 무게, 저림을 느낍니다." }, { t: "몸통 → 머리", d: "남은 시간 동안 골반, 배, 가슴, 팔, 목, 얼굴 순서로 이어 갑니다." }],
      ja: [{ t: "落ち着く", d: "腕を体の横に置いて仰向けになり、ゆっくり3回呼吸します。" }, { t: "足→脚", d: "足の裏に注意を向け、ふくらはぎ、太ももへ移り、温かさ・重さ・しびれを感じます。" }, { t: "胴→頭", d: "残りの時間、骨盤、お腹、胸、腕、首、顔の順に続けます。" }],
      es: [{ t: "Asentarse", d: "Boca arriba, brazos a los lados, haz tres respiraciones lentas." }, { t: "Pies → piernas", d: "Lleva la atención a las plantas de los pies, luego gemelos y muslos, notando calor, peso u hormigueo." }, { t: "Torso → cabeza", d: "Continúa por cadera, abdomen, pecho, brazos, cuello y cara durante el resto del tiempo." }]
    },
    caution: {
      en: "Falling asleep is common and harmless; try sitting or keeping the room bright if you want to stay alert.",
      ko: "잠드는 것은 흔하고 해롭지 않습니다. 깨어 있고 싶으면 앉거나 방을 밝게 해 보세요.",
      ja: "眠ってしまうのはよくあることで害はありません。目覚めていたいときは座るか、部屋を明るくしてみましょう。",
      es: "Dormirse es frecuente e inofensivo; si quieres mantenerte despierto, prueba sentado o con la habitación más iluminada."
    },
    evidence: ["khoury2015"], studio: { type: "routine", work: 60, rest: 20, rounds: 4 }
  },
  {
    id: "pmr", cat: "mental", icon: "pmr", diff: 1, time: 10, tags: ["sleep", "stress", "neck"], places: ["home", "gym"],
    name: { en: "PMR — Progressive Muscle Relaxation", ko: "점진적 근이완법 (PMR)", ja: "漸進的筋弛緩法（PMR）", es: "Relajación muscular progresiva (PMR)" },
    origin: { en: "USA · 1920s", ko: "미국 · 1920년대", ja: "アメリカ・1920年代", es: "EE. UU. · años 1920" },
    principle: {
      en: "Edmund Jacobson's method teaches you to squeeze a muscle group for five seconds and then release it for ten, noticing the contrast. The deliberate release lets the body learn what 'relaxed' actually feels like.",
      ko: "에드먼드 제이콥슨의 방법은 근육군을 5초간 힘주어 쥐었다가 10초간 놓아 주며 그 대비를 느끼게 합니다. 의도적으로 놓아 주면 몸이 '이완'이 실제로 어떤 느낌인지 배웁니다.",
      ja: "エドマンド・ジェイコブソンの方法は、筋肉群を5秒間ぎゅっと締めてから10秒間ゆるめ、その対比に気づく練習です。意識的に手放すことで、体が「リラックス」の実際の感覚を学びます。",
      es: "El método de Edmund Jacobson enseña a apretar un grupo muscular cinco segundos y soltarlo diez, notando el contraste. La liberación deliberada enseña al cuerpo qué se siente de verdad al estar «relajado»."
    },
    benefits: {
      en: ["Reduces muscle tension and anxiety", "Improves sleep onset and quality", "Is easy to learn and works anywhere"],
      ko: ["근육 긴장과 불안을 줄입니다", "잠드는 시간과 수면의 질을 개선합니다", "배우기 쉽고 어디서나 할 수 있습니다"],
      ja: ["筋肉の緊張と不安を減らす", "寝つきと睡眠の質を改善する", "覚えやすく、どこでもできる"],
      es: ["Reduce la tensión muscular y la ansiedad", "Mejora el inicio y la calidad del sueño", "Es fácil de aprender y funciona en cualquier lugar"]
    },
    equipment: { en: "Chair or mat", ko: "의자 또는 매트", ja: "椅子またはマット", es: "Silla o esterilla" },
    steps: {
      en: [{ t: "Tense & release: hands", d: "Clench both fists for five seconds, then let go completely for ten seconds and notice the warmth." }, { t: "Legs & core", d: "Squeeze thighs and buttocks for five seconds, release for ten; then pull the belly in and release." }, { t: "Shoulders & face", d: "Lift shoulders to ears, release; scrunch the face, release. Finish with three slow breaths." }],
      ko: [{ t: "손: 쥐고 놓기", d: "두 주먹을 5초간 쥐었다가 10초간 완전히 놓고, 그 따뜻함을 느낍니다." }, { t: "다리와 코어", d: "허벅지와 엉덩이를 5초간 긴장했다가 10초간 놓습니다. 이어서 배를 당겼다 놓습니다." }, { t: "어깨와 얼굴", d: "어깨를 귀까지 올렸다 놓고, 얼굴을 찌푸렸다 놓습니다. 천천히 세 번 호흡하며 마칩니다." }],
      ja: [{ t: "手：締めて手放す", d: "両拳を5秒間握り、10秒間完全にゆるめて温かさを感じます。" }, { t: "脚と体幹", d: "太ももとお尻を5秒間締めて10秒間ゆるめ、続いてお腹を引いてゆるめます。" }, { t: "肩と顔", d: "肩を耳まで上げてゆるめ、顔をしかめてゆるめます。ゆっくり3回呼吸して終えます。" }],
      es: [{ t: "Apretar y soltar: manos", d: "Cierra ambos puños cinco segundos, suelta por completo diez y nota el calor." }, { t: "Piernas y core", d: "Aprieta muslos y glúteos cinco segundos, suelta diez; luego mete el abdomen y suelta." }, { t: "Hombros y cara", d: "Sube los hombros a las orejas y suelta; arruga la cara y suelta. Termina con tres respiraciones lentas." }]
    },
    caution: {
      en: "Don't tense injured or cramped muscles; keep the squeeze at about 70% effort, never to pain.",
      ko: "다쳤거나 쥐가 난 근육은 긴장시키지 마세요. 힘은 70% 정도로, 절대 통증까지 가지 않게 합니다.",
      ja: "けがやこむら返りのある筋肉は締めません。力は7割程度で、痛みまで決して行きません。",
      es: "No tenses músculos lesionados o con calambres; mantén el apretón al 70 % del esfuerzo y nunca hasta el dolor."
    },
    evidence: ["manzoni2008", "donato2026"], studio: { type: "routine", work: 20, rest: 15, rounds: 5 }
  }
];

/* ------------------------------------------------------------------ */
/*  Evidence (31 verified references, checked via Crossref / PubMed)   */
/* ------------------------------------------------------------------ */
const REFS = [
  { id: "little2008", cat: "somatic", cite: "Little et al. (2008)", journal: "BMJ", title: "Randomised controlled trial of Alexander technique lessons, exercise, and massage (ATEAM) for chronic and recurrent back pain", doi: "10.1136/bmj.a884",
    note: { en: "The ATEAM trial: 24 Alexander lessons, plus walking and exercise, cut days in pain at 12 months; lessons and exercise each helped.", ko: "ATEAM 임상시험: 알렉산더 레슨 24회와 걷기·운동이 12개월 뒤 통증 일수를 줄였습니다. 레슨과 운동 각각이 도움이 됐습니다.", ja: "ATEAM試験：アレクサンダーのレッスン24回とウォーキング・運動が12か月後の痛みの日数を減らしました。レッスンも運動もそれぞれ効果がありました。", es: "Ensayo ATEAM: 24 lecciones de Alexander más caminata y ejercicio redujeron los días con dolor a los 12 meses; ambos ayudaron." } },
  { id: "noetel2024", cat: "popular", cite: "Noetel et al. (2024)", journal: "BMJ", title: "Effect of exercise for depression: systematic review and network meta-analysis of randomised controlled trials", doi: "10.1136/bmj-2023-075847",
    note: { en: "Network meta-analysis of 218 trials: walking, jogging, yoga and strength training were among the most effective exercises for depression.", ko: "218개 임상시험 네트워크 메타분석: 걷기, 조깅, 요가, 근력운동이 우울증에 가장 효과적인 운동으로 꼽혔습니다.", ja: "218試験のネットワークメタ解析：ウォーキング、ジョギング、ヨガ、筋力トレーニングがうつ病にもっとも効果的な運動に挙がりました。", es: "Metaanálisis en red de 218 ensayos: caminar, trotar, yoga y fuerza fueron los ejercicios más eficaces para la depresión." } },
  { id: "wieland2022", cat: "popular", cite: "Wieland et al. (2022)", journal: "Cochrane Database of Systematic Reviews", title: "Yoga for chronic non-specific low back pain", doi: "10.1002/14651858.CD010671.pub3",
    note: { en: "Cochrane review: yoga probably improves back function and may slightly reduce pain compared with no care.", ko: "코크란 리뷰: 요가는 허리 기능을 개선하고, 치료를 받지 않을 때보다 통증을 약간 줄일 수 있습니다.", ja: "コクランレビュー：ヨガは腰の機能を改善し、何もしない場合より痛みを少し減らす可能性があります。", es: "Revisión Cochrane: el yoga probablemente mejora la función lumbar y puede reducir algo el dolor frente a no tratar." } },
  { id: "yamato2015", cat: "popular", cite: "Yamato et al. (2015)", journal: "Cochrane Database of Systematic Reviews", title: "Pilates for low back pain", doi: "10.1002/14651858.CD010265.pub2",
    note: { en: "Cochrane review: Pilates improves pain and disability in chronic low-back pain a little more than minimal care.", ko: "코크란 리뷰: 필라테스는 만성 허리 통증의 통증과 불편을 최소한의 관리보다 조금 더 개선합니다.", ja: "コクランレビュー：ピラティスは慢性腰痛の痛みと障害を、最小限のケアより少し改善します。", es: "Revisión Cochrane: Pilates mejora el dolor y la discapacidad lumbar crónica algo más que el cuidado mínimo." } },
  { id: "lee2014", cat: "popular", cite: "Lee et al. (2014)", journal: "Journal of the American College of Cardiology", title: "Leisure-Time Running Reduces All-Cause and Cardiovascular Mortality Risk", doi: "10.1016/j.jacc.2014.04.058",
    note: { en: "Runners of any dose had lower all-cause and cardiovascular mortality than non-runners.", ko: "달리기를 하는 사람은 양과 관계없이 하지 않는 사람보다 전체 사망률과 심혈관 사망률이 낮았습니다.", ja: "走る人は距離や頻度にかかわらず、走らない人より全死亡・心血管死亡が少ない結果でした。", es: "Quienes corrían, con cualquier dosis, tuvieron menor mortalidad total y cardiovascular que quienes no corrían." } },
  { id: "pedisic2020", cat: "popular", cite: "Pedisic et al. (2020)", journal: "British Journal of Sports Medicine", title: "Is running associated with a lower risk of all-cause, cardiovascular and cancer mortality, and is the more the better? A systematic review and meta-analysis", doi: "10.1136/bjsports-2018-100493",
    note: { en: "Meta-analysis: running is linked to lower all-cause, cardiovascular and cancer mortality; more is not always better.", ko: "메타분석: 달리기는 전체·심혈관·암 사망률이 낮은 것과 관련됩니다. 많이 할수록 항상 좋은 것은 아닙니다.", ja: "メタ解析：ランニングは全死亡・心血管・がん死亡の低下と関連します。多くやれば良いとは限りません。", es: "Metaanálisis: correr se asocia con menor mortalidad total, cardiovascular y por cáncer; más no siempre es mejor." } },
  { id: "peng2025", cat: "popular", cite: "Peng et al. (2025)", journal: "Frontiers in Public Health", title: "An integrative review of the physical, mental, and socioeconomic benefits of outdoor hiking", doi: "10.3389/fpubh.2025.1700325",
    note: { en: "Integrative review: hiking benefits physical fitness, mental well-being and social connection.", ko: "통합 리뷰: 등산은 체력, 정신 건강, 사회적 연결에 도움이 됩니다.", ja: "統合レビュー：ハイキングは体力、心の健康、社会的つながりに良い影響を与えます。", es: "Revisión integradora: el senderismo aporta beneficios a la forma física, el bienestar mental y la conexión social." } },
  { id: "sturm2012", cat: "popular", cite: "Sturm et al. (2012)", journal: "Acta Psychiatrica Scandinavica", title: "Physical exercise through mountain hiking in high-risk suicide patients. A randomized crossover trial", doi: "10.1111/j.1600-0447.2012.01860.x",
    note: { en: "Randomised crossover trial: a mountain hiking programme lowered hopelessness and depression scores in high-risk patients.", ko: "무작위 교차 시험: 산악 등산 프로그램이 고위험 환자의 절망감과 우울 점수를 낮췄습니다.", ja: "無作為クロスオーバー試験：山岳ハイキングのプログラムが高リスク患者の絶望感と抑うつ得点を下げました。", es: "Ensayo cruzado aleatorizado: un programa de senderismo de montaña bajó la desesperanza y la depresión en pacientes de alto riesgo." } },
  { id: "oja2017", cat: "popular", cite: "Oja et al. (2017)", journal: "British Journal of Sports Medicine", title: "Associations of specific types of sports and exercise with all-cause and cardiovascular-disease mortality: a cohort study of 80 306 British adults", doi: "10.1136/bjsports-2016-096822",
    note: { en: "In 80,306 British adults, racket sports were associated with the largest mortality benefit, followed by swimming and aerobics.", ko: "영국 성인 80,306명 연구: 라켓 스포츠가 사망률 개선 효과가 가장 컸고, 수영과 에어로빅이 뒤를 이었습니다.", ja: "英国成人80,306人の研究：ラケットスポーツが死亡リスクの低下ともっとも強く関連し、水泳とエアロビクスが続きました。", es: "En 80 306 adultos británicos, los deportes de raqueta se asociaron con el mayor beneficio en mortalidad, seguidos de natación y aeróbic." } },
  { id: "momma2022", cat: "popular", cite: "Momma et al. (2022)", journal: "British Journal of Sports Medicine", title: "Muscle-strengthening activities are associated with lower risk and mortality in major non-communicable diseases: a systematic review and meta-analysis of cohort studies", doi: "10.1136/bjsports-2021-105061",
    note: { en: "Meta-analysis: about 30–60 minutes a week of muscle-strengthening activity is linked to lower risk of death and major chronic disease.", ko: "메타분석: 주당 약 30~60분의 근력운동이 사망과 주요 만성질환 위험 감소와 관련됩니다.", ja: "メタ解析：週に約30〜60分の筋力活動が、死亡と主要な慢性疾患のリスク低下と関連します。", es: "Metaanálisis: unos 30–60 minutos semanales de entrenamiento de fuerza se asocian con menor riesgo de muerte y de enfermedad crónica." } },
  { id: "hillier2015", cat: "somatic", cite: "Hillier & Worley (2015)", journal: "Evidence-Based Complementary and Alternative Medicine", title: "The Effectiveness of the Feldenkrais Method: A Systematic Review of the Evidence", doi: "10.1155/2015/752160",
    note: { en: "Systematic review: the Feldenkrais Method improves balance and mobility, with some evidence for pain and function.", ko: "체계적 문헌고찰: 펠든크라이스 메소드는 균형과 이동성을 개선하며, 통증과 기능에 대한 근거도 일부 있습니다.", ja: "系統的レビュー：フェルデンクライス法はバランスと移動能力を改善し、痛みや機能に関する根拠も一部あります。", es: "Revisión sistemática: el método Feldenkrais mejora equilibrio y movilidad, con alguna evidencia en dolor y función." } },
  { id: "wang2018", cat: "somatic", cite: "Wang et al. (2018)", journal: "BMJ", title: "Effect of tai chi versus aerobic exercise for fibromyalgia: comparative effectiveness randomized controlled trial", doi: "10.1136/bmj.k851",
    note: { en: "Randomised trial: tai chi was as effective as aerobic exercise for fibromyalgia symptoms.", ko: "무작위 시험: 태극권은 섬유근육통 증상에 유산소 운동만큼 효과가 있었습니다.", ja: "無作為試験：太極拳は線維筋痛症の症状に対して有酸素運動と同程度の効果がありました。", es: "Ensayo aleatorizado: el tai chi fue tan eficaz como el ejercicio aeróbico para la fibromialgia." } },
  { id: "lomasvega2017", cat: "somatic", cite: "Lomas-Vega et al. (2017)", journal: "Journal of the American Geriatrics Society", title: "Tai Chi for Risk of Falls. A Meta-analysis", doi: "10.1111/jgs.15008",
    note: { en: "Meta-analysis: tai chi reduces the rate of falls in older adults, especially with longer-term practice.", ko: "메타분석: 태극권은 노인의 낙상률을 줄이며, 오래 실천할수록 효과가 큽니다.", ja: "メタ解析：太極拳は高齢者の転倒率を下げ、長く続けるほど効果が大きくなります。", es: "Metaanálisis: el tai chi reduce las caídas en adultos mayores, sobre todo con práctica prolongada." } },
  { id: "sun2026", cat: "somatic", cite: "Sun et al. (2026)", journal: "PeerJ", title: "Comparative efficacy of six traditional Chinese mind-body exercise therapies on sleep quality and quality of life in middle-aged and older adults", doi: "10.7717/peerj.22091",
    note: { en: "Network meta-analysis: traditional Chinese mind-body exercises such as qigong and baduanjin improved sleep quality in middle-aged and older adults.", ko: "네트워크 메타분석: 기공·팔단금 같은 중국 전통 심신 운동이 중장년과 노인의 수면의 질을 개선했습니다.", ja: "ネットワークメタ解析：気功や八段錦などの中国伝統の心身運動が、中高年の睡眠の質を改善しました。", es: "Metaanálisis en red: ejercicios tradicionales chinos como qigong y baduanjin mejoraron la calidad del sueño en adultos medios y mayores." } },
  { id: "buxton2022", cat: "somatic", cite: "Buxton et al. (2022)", journal: "Journal of Strength and Conditioning Research", title: "The Effects of a Novel Quadrupedal Movement Training Program on Functional Movement, Range of Motion, Muscular Strength, and Endurance", doi: "10.1519/JSC.0000000000003818",
    note: { en: "RCT: eight weeks of quadrupedal (Animal Flow-style) training improved functional movement scores and range of motion.", ko: "무작위 시험: 8주간의 네발 기기(애니멀 플로우식) 훈련이 기능적 움직임 점수와 관절 가동 범위를 개선했습니다.", ja: "無作為試験：8週間の四つ這い（アニマルフロー式）トレーニングが機能的な動きの得点と関節可動域を改善しました。", es: "ECA: ocho semanas de entrenamiento cuadrúpedo (estilo Animal Flow) mejoraron la puntuación de movimiento funcional y la movilidad articular." } },
  { id: "savas2025", cat: "somatic", cite: "Savaş et al. (2025)", journal: "Pamukkale Journal of Sport Sciences", title: "Animal Flow as a Supplementary Training Tool for Basketball: A 12-Week Randomized Controlled Trial", doi: "10.54141/psbd.1672553",
    note: { en: "RCT in basketball players: 12 weeks of added Animal Flow improved agility, core endurance and flexibility.", ko: "농구 선수 대상 무작위 시험: 12주간 애니멀 플로우를 더한 훈련이 민첩성, 코어 지구력, 유연성을 개선했습니다.", ja: "バスケットボール選手の無作為試験：12週間のアニマルフロー追加が敏捷性・体幹持久力・柔軟性を改善しました。", es: "ECA en jugadores de baloncesto: 12 semanas de Animal Flow añadido mejoraron agilidad, resistencia del core y flexibilidad." } },
  { id: "wu2026", cat: "somatic", cite: "Wu et al. (2026)", journal: "Life", title: "Changes in Cardiometabolic Risk Factors Following Nordic Walking in Adults with Prediabetes or Diabetes: A Systematic Review", doi: "10.3390/life16071159",
    note: { en: "Systematic review: Nordic walking improved cardiometabolic risk factors in adults with prediabetes or diabetes.", ko: "체계적 문헌고찰: 노르딕 워킹이 당뇨병전기·당뇨병 성인의 심혈관 대사 위험 인자를 개선했습니다.", ja: "系統的レビュー：ノルディックウォーキングが糖尿病予備群・糖尿病の成人の心血管代謝リスク因子を改善しました。", es: "Revisión sistemática: la marcha nórdica mejoró factores de riesgo cardiometabólico en adultos con prediabetes o diabetes." } },
  { id: "kotarsky2018", cat: "somatic", cite: "Kotarsky et al. (2018)", journal: "Journal of Strength and Conditioning Research", title: "Effect of Progressive Calisthenic Push-up Training on Muscle Strength and Thickness", doi: "10.1519/JSC.0000000000002345",
    note: { en: "RCT: progressive calisthenic push-up training increased upper-body strength comparably to bench press training.", ko: "무작위 시험: 점진적 푸시업 훈련이 벤치프레스만큼 상체 근력을 높였습니다.", ja: "無作為試験：漸進的な腕立て伏せトレーニングがベンチプレスの練習と同程度に上半身の筋力を高めました。", es: "ECA: el entrenamiento progresivo de flexiones aumentó la fuerza del tren superior de forma comparable al press de banca." } },
  { id: "ljubojevic2026", cat: "somatic", cite: "Ljubojević et al. (2026)", journal: "Revista Cultura Científica", title: "Effects of Barre Fitness Training on Handgrip Strength and Leg Press Performance in Physically Inactive Perimenopausal Women: A Randomized Controlled Trial", doi: "10.70517/revcc2624203",
    note: { en: "RCT: eight weeks of barre fitness improved grip and leg strength in physically inactive perimenopausal women.", ko: "무작위 시험: 8주간 바레 운동이 운동이 부족한 폐경 이행기 여성의 악력과 하지 근력을 개선했습니다.", ja: "無作為試験：8週間のバレーフィットネスが、運動不足の更年期移行期女性の握力と脚の筋力を改善しました。", es: "ECA: ocho semanas de barre fitness mejoraron la fuerza de agarre y de piernas en mujeres perimenopáusicas inactivas." } },
  { id: "balban2023", cat: "mental", cite: "Balban et al. (2023)", journal: "Cell Reports Medicine", title: "Brief structured respiration practices enhance mood and reduce physiological arousal", doi: "10.1016/j.xcrm.2022.100895",
    note: { en: "RCT: five minutes of daily cyclic sighing — and to a lesser degree box breathing — improved mood and lowered physiological arousal.", ko: "무작위 시험: 매일 5분의 반복 한숨 호흡, 그리고 정도는 덜하지만 박스 호흡도 기분을 개선하고 생리적 각성을 낮췄습니다.", ja: "無作為試験：毎日5分のサイクリック・サイング、そして程度は低いもののボックスブリージングも気分を高め生理的覚醒を下げました。", es: "ECA: cinco minutos diarios de suspiros cíclicos —y en menor grado la respiración de caja— mejoraron el ánimo y redujeron la activación fisiológica." } },
  { id: "dujawara2026", cat: "mental", cite: "Dujawara et al. (2026)", journal: "Applied Psychophysiology and Biofeedback", title: "Systematic Review of Randomised Controlled Trials Evaluating Box Breathing for Stress, Autonomic, and Clinical Outcomes", doi: "10.1007/s10484-026-09812-7",
    note: { en: "Systematic review of RCTs: box breathing shows early evidence for lowering stress and shifting autonomic measures.", ko: "무작위 시험 체계적 고찰: 박스 호흡은 스트레스 완화와 자율신경 지표 변화에 대한 초기 근거를 보입니다.", ja: "無作為化試験の系統的レビュー：ボックスブリージングはストレス軽減と自律神経指標の変化について初期の根拠を示しています。", es: "Revisión sistemática de ECA: la respiración de caja muestra evidencia temprana de menor estrés y cambios autonómicos." } },
  { id: "avcik2026", cat: "mental", cite: "Avcık et al. (2026)", journal: "Applied Psychophysiology and Biofeedback", title: "Acute Psychophysiological Effects Of 4-7-8 And Nadi Shodhana Breathing: A Randomized Crossover Study", doi: "10.1007/s10484-026-09811-8",
    note: { en: "Randomised crossover study: a single 4-7-8 breathing session changed acute psychophysiological stress measures.", ko: "무작위 교차 연구: 4-7-8 호흡 한 번이 급성 심리·생리적 스트레스 지표를 바꿨습니다.", ja: "無作為クロスオーバー研究：4-7-8呼吸を1回行うだけで、急性の心理・生理的ストレス指標が変化しました。", es: "Estudio cruzado aleatorizado: una sola sesión de respiración 4-7-8 cambió medidas agudas de estrés psicofisiológico." } },
  { id: "laborde2022", cat: "mental", cite: "Laborde et al. (2022)", journal: "Neuroscience & Biobehavioral Reviews", title: "Effects of voluntary slow breathing on heart rate and heart rate variability: A systematic review and a meta-analysis", doi: "10.1016/j.neubiorev.2022.104711",
    note: { en: "Meta-analysis: voluntary slow breathing increases heart-rate variability and lowers heart rate.", ko: "메타분석: 의도적인 느린 호흡은 심박변이도를 높이고 심박수를 낮춥니다.", ja: "メタ解析：意図的なスローダイブリージングは心拍変動を高め、心拍数を下げます。", es: "Metaanálisis: la respiración lenta voluntaria aumenta la variabilidad de la frecuencia cardiaca y baja el pulso." } },
  { id: "lehrer2014", cat: "mental", cite: "Lehrer & Gevirtz (2014)", journal: "Frontiers in Psychology", title: "Heart rate variability biofeedback: how and why does it work?", doi: "10.3389/fpsyg.2014.00756",
    note: { en: "Review: breathing near 5.5 breaths per minute maximises heart-rate variability and the baroreflex.", ko: "리뷰: 분당 약 5.5회 호흡이 심박변이도와 압수용기 반사를 최대화합니다.", ja: "レビュー：1分に約5.5回の呼吸が心拍変動と圧受容器反射を最大化します。", es: "Revisión: respirar cerca de 5,5 veces por minuto maximiza la variabilidad cardiaca y el barorreflejo." } },
  { id: "jain2026", cat: "mental", cite: "Jain et al. (2026)", journal: "Annals of Neurosciences", title: "Yoga Nidra Versus Music Therapy for Sleep and Mental Well-being in Post-COVID-19 Hospitalised Patients: A Three-arm Randomised Controlled Trial", doi: "10.1177/09727531261451357",
    note: { en: "Three-arm RCT: yoga nidra improved sleep and mental well-being compared with music therapy.", ko: "세 군 무작위 시험: 요가 니드라는 음악 치료와 비교해 수면과 정신적 안녕을 개선했습니다.", ja: "3群無作為試験：ヨガニドラは音楽療法と比べて睡眠と心の健康を改善しました。", es: "ECA de tres brazos: el yoga nidra mejoró el sueño y el bienestar mental frente a la musicoterapia." } },
  { id: "baruah2026", cat: "mental", cite: "Baruah et al. (2026)", journal: "Complementary Therapies in Medicine", title: "Yoga-Nidra as a complementary therapy for reducing psychological distress and enhancing quality of life in cancer patients: A randomised controlled trial", doi: "10.1016/j.ctim.2025.103313",
    note: { en: "RCT: yoga nidra reduced psychological distress and improved quality of life in cancer patients.", ko: "무작위 시험: 요가 니드라가 암 환자의 심리적 고통을 줄이고 삶의 질을 높였습니다.", ja: "無作為試験：ヨガニドラががん患者の心理的苦痛を減らし、QOLを高めました。", es: "ECA: el yoga nidra redujo el malestar psicológico y mejoró la calidad de vida en pacientes con cáncer." } },
  { id: "kotera2020", cat: "mental", cite: "Kotera et al. (2020)", journal: "International Journal of Mental Health and Addiction", title: "Effects of Shinrin-Yoku (Forest Bathing) and Nature Therapy on Mental Health: a Systematic Review and Meta-analysis", doi: "10.1007/s11469-020-00363-4",
    note: { en: "Meta-analysis: forest bathing produced small but significant improvements in depression and anxiety.", ko: "메타분석: 산림욕은 우울과 불안에 작지만 유의미한 개선을 보였습니다.", ja: "メタ解析：森林浴は抑うつと不安に小さくも有意な改善をもたらしました。", es: "Metaanálisis: el baño de bosque produjo mejoras pequeñas pero significativas en depresión y ansiedad." } },
  { id: "park2010", cat: "mental", cite: "Park et al. (2010)", journal: "Environmental Health and Preventive Medicine", title: "The physiological effects of Shinrin-yoku (taking in the forest atmosphere or forest bathing): evidence from field experiments in 24 forests across Japan", doi: "10.1007/s12199-009-0086-9",
    note: { en: "Field experiments in 24 Japanese forests: forest bathing lowered salivary cortisol, pulse rate and blood pressure.", ko: "일본 24개 숲 현장 실험: 산림욕이 타액 코르티솔, 맥박, 혈압을 낮췄습니다.", ja: "日本24か所の森での現場実験：森林浴が唾液コルチゾール、脈拍、血圧を下げました。", es: "Experimentos de campo en 24 bosques japoneses: el baño de bosque bajó el cortisol salival, el pulso y la presión arterial." } },
  { id: "khoury2015", cat: "mental", cite: "Khoury et al. (2015)", journal: "Journal of Psychosomatic Research", title: "Mindfulness-based stress reduction for healthy individuals: A meta-analysis", doi: "10.1016/j.jpsychores.2015.03.009",
    note: { en: "Meta-analysis of 29 studies: MBSR reduced stress, anxiety and depression in healthy people.", ko: "29개 연구 메타분석: MBSR이 건강한 사람의 스트레스, 불안, 우울을 낮췄습니다.", ja: "29研究のメタ解析：MBSRが健康な人のストレス・不安・抑うつを下げました。", es: "Metaanálisis de 29 estudios: el MBSR redujo estrés, ansiedad y depresión en personas sanas." } },
  { id: "manzoni2008", cat: "mental", cite: "Manzoni et al. (2008)", journal: "BMC Psychiatry", title: "Relaxation training for anxiety: a ten-years systematic review with meta-analysis", doi: "10.1186/1471-244X-8-41",
    note: { en: "Meta-analysis: relaxation training — including progressive muscle relaxation — is effective for anxiety, comparable to other relaxation methods.", ko: "메타분석: 점진적 근이완을 포함한 이완 훈련은 다른 이완법과 비슷한 수준으로 불안에 효과가 있습니다.", ja: "メタ解析：漸進的筋弛緩を含むリラクセーショントレーニングは、他のリラックス法と同程度に不安に効果があります。", es: "Metaanálisis: el entrenamiento de relajación —incluida la relajación muscular progresiva— es eficaz para la ansiedad, similar a otros métodos." } },
  { id: "donato2026", cat: "mental", cite: "Donato et al. (2026)", journal: "Journal of Psychosomatic Research", title: "Progressive muscle relaxation technique improves sleep quality and mental health: A systematic review and meta-analysis of randomized controlled trials", doi: "10.1016/j.jpsychores.2026.112563",
    note: { en: "Meta-analysis of RCTs: progressive muscle relaxation improved sleep quality and mental health.", ko: "무작위 시험 메타분석: 점진적 근이완법이 수면의 질과 정신 건강을 개선했습니다.", ja: "無作為化試験のメタ解析：漸進的筋弛緩法が睡眠の質とメンタルヘルスを改善しました。", es: "Metaanálisis de ECA: la relajación muscular progresiva mejoró la calidad del sueño y la salud mental." } }
];

/* ------------------------------------------------------------------ */
/*  UI strings                                                         */
/* ------------------------------------------------------------------ */
const UI = {
  en: {
    "title": "World Wellness Atlas — 18 wellness practices, breath studio & evidence",
    "brand": "World Wellness Atlas", "about": "About",
    "skip": "Skip to content",
    "tab.atlas": "Atlas", "tab.matcher": "Matcher", "tab.studio": "Studio", "tab.evidence": "Evidence", "tabs.label": "Sections",
    "atlas.h1": "A world of wellness practices, gathered in one place.",
    "atlas.lead": "From the yoga mat to the Alexander chair, from box breathing to forest bathing — eighteen practices with the principle behind each, a three-minute start, and the research that supports it.",
    "search.ph": "Search a practice, country or concern",
    "search.label": "Search practices",
    "filter.catLabel": "Lineage",
    "cat.all": "All", "cat.popular": "Popular movement", "cat.somatic": "Hidden & somatic", "cat.mental": "Mind & breath",
    "filter.concernLabel": "What does your body ask for today?",
    "concern.neck": "Neck & back", "concern.stress": "Stress & burnout", "concern.sleep": "Sleep", "concern.energy": "Energy", "concern.focus": "Focus",
    "atlas.count": "{shown} of {total} practices",
    "atlas.empty": "Nothing matches these filters. Try another concern or clear the search.",
    "atlas.clear": "Clear filters",
    "card.min": "{n} min", "card.open": "View practice",
    "diff.1": "Easy start", "diff.2": "Beginner", "diff.3": "Intermediate", "diff.4": "Advanced", "diff.5": "Expert",
    "detail.close": "Close", "detail.principle": "The principle", "detail.benefits": "What it does for you",
    "detail.steps": "Try it now — 3 minutes", "detail.caution": "Go gently", "detail.evidence": "Evidence",
    "detail.equipment": "You'll need", "detail.studio": "Open in Studio", "detail.checkin": "Mark done for today", "detail.done": "Added to today's check-in",
    "detail.doi": "Open DOI",
    "matcher.h2": "A one-minute prescription for today",
    "matcher.lead": "Tell me how you feel, how much time you have and where you are. You'll get one movement, one somatic reset and one breath practice.",
    "matcher.q.state": "How do you feel right now?", "matcher.q.time": "How much time do you have?", "matcher.q.place": "Where are you?",
    "time.5": "5 min", "time.15": "15 min", "time.30": "30 min+",
    "place.home": "Home / mat", "place.outdoor": "Outdoors", "place.gym": "Gym",
    "matcher.resultTitle": "Today's routine",
    "matcher.total": "Fits your {time} window in three parts",
    "matcher.col1": "Move", "matcher.col2": "Somatic reset", "matcher.col3": "Breathe & settle",
    "matcher.why": "Good for {tag} · {place}",
    "matcher.studio": "Start in Studio", "matcher.checkin": "Log it", "matcher.shuffle": "Try another combination",
    "studio.h2": "Studio",
    "studio.lead": "A breathing guide and an interval timer that run entirely in your browser — with a soft bell, and a check-in that stays on this device.",
    "studio.mode.breath": "Breath guide", "studio.mode.routine": "Routine timer",
    "studio.pattern": "Breathing pattern", "studio.duration": "Session length",
    "pattern.box": "Box 4-4-4-4", "pattern.b478": "4-7-8", "pattern.resonance": "Resonance 5.5",
    "dur.1": "1 min", "dur.3": "3 min", "dur.5": "5 min",
    "studio.start": "Start", "studio.pause": "Pause", "studio.resume": "Resume", "studio.reset": "Reset",
    "phase.prepare": "Get ready", "phase.inhale": "Inhale", "phase.hold": "Hold", "phase.exhale": "Exhale",
    "phase.work": "Work", "phase.rest": "Rest", "phase.done": "Complete", "studio.ready": "Ready",
    "studio.cycle": "Cycle {n} of {total}",
    "studio.breathNote": "Follow the circle: it grows as you inhale, holds, and settles as you exhale.",
    "studio.routine.practice": "Practice", "studio.routine.plan": "{rounds} rounds · {work}s work · {rest}s rest",
    "studio.routine.round": "Round {n} of {total}", "studio.routine.prepareNote": "Three seconds to get into position.",
    "studio.bell": "Soft bell",
    "studio.routineNote": "Any movement practice can be done in short rounds. Follow the timer — no counting needed.",
    "checkin.title": "Today's check-in", "checkin.streak": "{n}-day streak", "checkin.streak0": "Your streak starts with one session today.",
    "checkin.today0": "Nothing logged yet today.", "checkin.todayN": "{n} logged today", "checkin.clear": "Clear today",
    "checkin.note": "Saved only in this browser.", "checkin.toast": "Logged. Well done.", "checkin.min": "{n} min",
    "evidence.h2": "What the research says",
    "evidence.lead": "Only studies we could verify by DOI are listed here. One study rarely settles a question — treat this as a map, not a prescription.",
    "evidence.disclaimer": "This app is for education, not medical advice. If you are pregnant, injured or managing a condition, talk to a clinician before a new practice.",
    "evidence.open": "Read on DOI",
    "footer.privacy": "No account, no server, no tracking. Everything you tap stays in this browser.",
    "footer.note": "Educational information, not medical advice.",
    "footer.about": "About World Wellness Atlas", "lang.label": "Language", "nojs": "This app needs JavaScript to run."
  },
  ko: {
    "title": "세계 웰니스 아틀라스 — 18가지 수련, 호흡 스튜디오, 논문 근거",
    "brand": "세계 웰니스 아틀라스", "about": "소개",
    "skip": "본문으로 건너뛰기",
    "tab.atlas": "백과", "tab.matcher": "맞춤 처방", "tab.studio": "스튜디오", "tab.evidence": "논문 근거", "tabs.label": "화면",
    "atlas.h1": "세계의 웰니스 수련을 한곳에 모았습니다.",
    "atlas.lead": "요가 매트에서 알렉산더 의자까지, 박스 호흡에서 산림욕까지. 열여덟 가지 수련의 원리와 오늘 3분 시작법, 그리고 이를 뒷받침하는 연구를 함께 담았습니다.",
    "search.ph": "수련, 나라, 고민으로 검색",
    "search.label": "수련 검색",
    "filter.catLabel": "갈래",
    "cat.all": "전체", "cat.popular": "대중 운동", "cat.somatic": "희귀·소매틱", "cat.mental": "정신건강·호흡",
    "filter.concernLabel": "오늘 몸이 원하는 것은?",
    "concern.neck": "목·허리", "concern.stress": "스트레스·번아웃", "concern.sleep": "수면", "concern.energy": "체력", "concern.focus": "집중력",
    "atlas.count": "{total}가지 중 {shown}가지",
    "atlas.empty": "조건에 맞는 수련이 없습니다. 다른 고민을 고르거나 검색을 지워 보세요.",
    "atlas.clear": "필터 지우기",
    "card.min": "{n}분", "card.open": "자세히 보기",
    "diff.1": "누구나", "diff.2": "초급", "diff.3": "중급", "diff.4": "고급", "diff.5": "전문",
    "detail.close": "닫기", "detail.principle": "핵심 원리", "detail.benefits": "몸과 마음에 좋은 점",
    "detail.steps": "오늘 3분 따라 하기", "detail.caution": "안전 주의점", "detail.evidence": "학술 근거",
    "detail.equipment": "준비물", "detail.studio": "스튜디오에서 시작", "detail.checkin": "오늘 완료로 체크", "detail.done": "오늘 체크인에 담았습니다",
    "detail.doi": "DOI 열기",
    "matcher.h2": "1분 오늘의 맞춤 처방",
    "matcher.lead": "지금 기분, 쓸 수 있는 시간, 장소를 고르면 대중 운동 1개, 희귀 소매틱 1개, 정신건강 호흡 1개를 조합해 드립니다.",
    "matcher.q.state": "지금 몸과 마음은 어떤가요?", "matcher.q.time": "쓸 수 있는 시간은?", "matcher.q.place": "지금 있는 곳은?",
    "time.5": "5분", "time.15": "15분", "time.30": "30분 이상",
    "place.home": "집·매트", "place.outdoor": "야외", "place.gym": "헬스장",
    "matcher.resultTitle": "오늘의 루틴",
    "matcher.total": "{time} 시간에 맞춘 세 부분 루틴",
    "matcher.col1": "몸 움직이기", "matcher.col2": "소매틱 리셋", "matcher.col3": "호흡·이완",
    "matcher.why": "{tag}에 좋음 · {place}",
    "matcher.studio": "스튜디오에서 시작", "matcher.checkin": "완료 체크", "matcher.shuffle": "다른 조합 보기",
    "studio.h2": "스튜디오",
    "studio.lead": "브라우저 안에서만 도는 호흡 가이드와 인터벌 타이머입니다. 부드러운 종소리와 이 기기에만 남는 체크인을 곁들였습니다.",
    "studio.mode.breath": "호흡 가이드", "studio.mode.routine": "루틴 타이머",
    "studio.pattern": "호흡 패턴", "studio.duration": "진행 시간",
    "pattern.box": "박스 4-4-4-4", "pattern.b478": "4-7-8", "pattern.resonance": "공명 호흡 5.5",
    "dur.1": "1분", "dur.3": "3분", "dur.5": "5분",
    "studio.start": "시작", "studio.pause": "일시정지", "studio.resume": "계속", "studio.reset": "초기화",
    "phase.prepare": "준비", "phase.inhale": "들이쉬기", "phase.hold": "멈추기", "phase.exhale": "내쉬기",
    "phase.work": "동작", "phase.rest": "휴식", "phase.done": "완료", "studio.ready": "준비됨",
    "studio.cycle": "{total}주기 중 {n}주기",
    "studio.breathNote": "원을 따라가세요. 들이쉴 때 커지고, 멈추고, 내쉴 때 작아집니다.",
    "studio.routine.practice": "수련 고르기", "studio.routine.plan": "{rounds}라운드 · {work}초 동작 · {rest}초 휴식",
    "studio.routine.round": "{total}라운드 중 {n}라운드", "studio.routine.prepareNote": "자세를 잡을 3초를 드립니다.",
    "studio.bell": "부드러운 종소리",
    "studio.routineNote": "어떤 움직임 수련이든 짧은 라운드로 나눠 할 수 있습니다. 타이머만 따라가세요.",
    "checkin.title": "오늘의 체크인", "checkin.streak": "{n}일 연속", "checkin.streak0": "오늘 한 번 하면 연속 기록이 시작됩니다.",
    "checkin.today0": "오늘은 아직 기록이 없습니다.", "checkin.todayN": "오늘 {n}개 완료", "checkin.clear": "오늘 기록 지우기",
    "checkin.note": "이 브라우저에만 저장됩니다.", "checkin.toast": "기록했습니다. 잘하셨어요.", "checkin.min": "{n}분",
    "evidence.h2": "연구가 말하는 것",
    "evidence.lead": "DOI로 확인한 논문만 실었습니다. 한 편의 연구가 모든 것을 정하지는 않습니다. 처방이 아니라 지도로 읽어 주세요.",
    "evidence.disclaimer": "이 앱은 교육용이며 의학적 조언이 아닙니다. 임신 중이거나 다쳤거나 질환을 관리 중이라면 새 수련 전에 의료진과 상담하세요.",
    "evidence.open": "DOI에서 보기",
    "footer.privacy": "계정도 서버도 추적도 없습니다. 누르는 모든 기록은 이 브라우저에만 남습니다.",
    "footer.note": "교육용 정보이며 의학적 조언이 아닙니다.",
    "footer.about": "세계 웰니스 아틀라스 소개", "lang.label": "언어", "nojs": "이 앱은 자바스크립트가 필요합니다."
  },
  ja: {
    "title": "世界ウェルネス図鑑 — 18の実践、呼吸スタジオ、研究の根拠",
    "brand": "世界ウェルネス図鑑", "about": "紹介",
    "skip": "本文へスキップ",
    "tab.atlas": "図鑑", "tab.matcher": "マッチャー", "tab.studio": "スタジオ", "tab.evidence": "エビデンス", "tabs.label": "セクション",
    "atlas.h1": "世界のウェルネスの実践を、ひとつの場所に。",
    "atlas.lead": "ヨガマットからアレクサンダーの椅子まで、ボックスブリージングから森林浴まで。18の実践について、原理・3分で始める方法・裏づけとなる研究をまとめました。",
    "search.ph": "実践・国・悩みで検索",
    "search.label": "実践を検索",
    "filter.catLabel": "系統",
    "cat.all": "すべて", "cat.popular": "身近な運動", "cat.somatic": "知られざる・ソマティック", "cat.mental": "心と呼吸",
    "filter.concernLabel": "今日、体は何を求めていますか？",
    "concern.neck": "首・腰", "concern.stress": "ストレス・疲労", "concern.sleep": "睡眠", "concern.energy": "体力", "concern.focus": "集中力",
    "atlas.count": "{total}件中{shown}件",
    "atlas.empty": "条件に合う実践がありません。別の悩みを選ぶか検索を消してください。",
    "atlas.clear": "絞り込みを解除",
    "card.min": "{n}分", "card.open": "詳しく見る",
    "diff.1": "やさしい", "diff.2": "初級", "diff.3": "中級", "diff.4": "上級", "diff.5": "熟練",
    "detail.close": "閉じる", "detail.principle": "原理", "detail.benefits": "からだと心への効果",
    "detail.steps": "今日3分で試す", "detail.caution": "安全の注意", "detail.evidence": "研究の根拠",
    "detail.equipment": "用意するもの", "detail.studio": "スタジオで開始", "detail.checkin": "今日の完了にする", "detail.done": "今日のチェックインに追加しました",
    "detail.doi": "DOIを開く",
    "matcher.h2": "1分で今日の処方",
    "matcher.lead": "今の気分、使える時間、場所を選ぶと、身近な運動・ソマティック・呼吸を1つずつ組み合わせます。",
    "matcher.q.state": "今、からだと心は？", "matcher.q.time": "使える時間は？", "matcher.q.place": "今いる場所は？",
    "time.5": "5分", "time.15": "15分", "time.30": "30分以上",
    "place.home": "家・マット", "place.outdoor": "屋外", "place.gym": "ジム",
    "matcher.resultTitle": "今日のルーティン",
    "matcher.total": "{time}に収まる3パート",
    "matcher.col1": "動く", "matcher.col2": "ソマティック・リセット", "matcher.col3": "呼吸・リラックス",
    "matcher.why": "{tag}に良い・{place}",
    "matcher.studio": "スタジオで開始", "matcher.checkin": "記録する", "matcher.shuffle": "別の組み合わせを見る",
    "studio.h2": "スタジオ",
    "studio.lead": "ブラウザの中だけで動く呼吸ガイドとインターバルタイマー。やさしいベルと、この端末にだけ残るチェックイン付きです。",
    "studio.mode.breath": "呼吸ガイド", "studio.mode.routine": "ルーティンタイマー",
    "studio.pattern": "呼吸パターン", "studio.duration": "セッション時間",
    "pattern.box": "ボックス 4-4-4-4", "pattern.b478": "4-7-8", "pattern.resonance": "共鳴呼吸 5.5",
    "dur.1": "1分", "dur.3": "3分", "dur.5": "5分",
    "studio.start": "開始", "studio.pause": "一時停止", "studio.resume": "再開", "studio.reset": "リセット",
    "phase.prepare": "準備", "phase.inhale": "吸う", "phase.hold": "止める", "phase.exhale": "吐く",
    "phase.work": "動く", "phase.rest": "休む", "phase.done": "完了", "studio.ready": "準備完了",
    "studio.cycle": "全{total}サイクル中 {n}",
    "studio.breathNote": "円に合わせて：吸うと大きくなり、止まり、吐くと小さくなります。",
    "studio.routine.practice": "実践を選ぶ", "studio.routine.plan": "{rounds}ラウンド・{work}秒動く・{rest}秒休む",
    "studio.routine.round": "全{total}ラウンド中 {n}", "studio.routine.prepareNote": "姿勢を整える3秒です。",
    "studio.bell": "やさしいベル",
    "studio.routineNote": "どの運動も短いラウンドに分けてできます。タイマーに合わせるだけ。",
    "checkin.title": "今日のチェックイン", "checkin.streak": "{n}日連続", "checkin.streak0": "今日1回やれば連続記録が始まります。",
    "checkin.today0": "今日はまだ記録がありません。", "checkin.todayN": "今日{n}件完了", "checkin.clear": "今日の記録を消す",
    "checkin.note": "このブラウザにだけ保存されます。", "checkin.toast": "記録しました。お見事です。", "checkin.min": "{n}分",
    "evidence.h2": "研究が示すこと",
    "evidence.lead": "DOIで確認できた研究だけを載せています。1つの研究ですべてが決まるわけではありません。処方ではなく地図として読んでください。",
    "evidence.disclaimer": "このアプリは教育目的で、医療アドバイスではありません。妊娠中・けが・持病がある方は、新しい実践の前に医療者に相談してください。",
    "evidence.open": "DOIで読む",
    "footer.privacy": "アカウントもサーバーも追跡もなし。タップしたものはすべてこのブラウザに残ります。",
    "footer.note": "教育情報であり、医療アドバイスではありません。",
    "footer.about": "世界ウェルネス図鑑について", "lang.label": "言語", "nojs": "このアプリはJavaScriptが必要です。"
  },
  es: {
    "title": "Atlas Mundial del Bienestar — 18 prácticas, estudio de respiración y evidencia",
    "brand": "Atlas Mundial del Bienestar", "about": "Acerca de",
    "skip": "Ir al contenido",
    "tab.atlas": "Atlas", "tab.matcher": "Receta", "tab.studio": "Estudio", "tab.evidence": "Evidencia", "tabs.label": "Secciones",
    "atlas.h1": "Prácticas de bienestar de todo el mundo, reunidas en un solo lugar.",
    "atlas.lead": "De la esterilla de yoga a la silla de Alexander, de la respiración de caja al baño de bosque: dieciocho prácticas con su principio, un inicio de tres minutos y la investigación que las respalda.",
    "search.ph": "Busca práctica, país o necesidad",
    "search.label": "Buscar prácticas",
    "filter.catLabel": "Linaje",
    "cat.all": "Todo", "cat.popular": "Movimiento popular", "cat.somatic": "Ocultas y somáticas", "cat.mental": "Mente y respiración",
    "filter.concernLabel": "¿Qué pide tu cuerpo hoy?",
    "concern.neck": "Cuello y espalda", "concern.stress": "Estrés y agotamiento", "concern.sleep": "Sueño", "concern.energy": "Energía", "concern.focus": "Concentración",
    "atlas.count": "{shown} de {total} prácticas",
    "atlas.empty": "Nada coincide con estos filtros. Prueba otra necesidad o borra la búsqueda.",
    "atlas.clear": "Limpiar filtros",
    "card.min": "{n} min", "card.open": "Ver práctica",
    "diff.1": "Fácil", "diff.2": "Principiante", "diff.3": "Intermedio", "diff.4": "Avanzado", "diff.5": "Experto",
    "detail.close": "Cerrar", "detail.principle": "El principio", "detail.benefits": "Qué te aporta",
    "detail.steps": "Pruébalo ahora · 3 minutos", "detail.caution": "Con cuidado", "detail.evidence": "Evidencia",
    "detail.equipment": "Necesitas", "detail.studio": "Abrir en el Estudio", "detail.checkin": "Marcar como hecho hoy", "detail.done": "Añadido al registro de hoy",
    "detail.doi": "Abrir DOI",
    "matcher.h2": "Una receta de un minuto para hoy",
    "matcher.lead": "Dime cómo te sientes, cuánto tiempo tienes y dónde estás. Recibirás un movimiento, un reinicio somático y una práctica de respiración.",
    "matcher.q.state": "¿Cómo te sientes ahora?", "matcher.q.time": "¿Cuánto tiempo tienes?", "matcher.q.place": "¿Dónde estás?",
    "time.5": "5 min", "time.15": "15 min", "time.30": "30 min+",
    "place.home": "Casa / esterilla", "place.outdoor": "Al aire libre", "place.gym": "Gimnasio",
    "matcher.resultTitle": "La rutina de hoy",
    "matcher.total": "Cabe en tu ventana de {time} en tres partes",
    "matcher.col1": "Mover", "matcher.col2": "Reinicio somático", "matcher.col3": "Respirar y calmar",
    "matcher.why": "Bueno para {tag} · {place}",
    "matcher.studio": "Empezar en el Estudio", "matcher.checkin": "Registrar", "matcher.shuffle": "Probar otra combinación",
    "studio.h2": "Estudio",
    "studio.lead": "Una guía de respiración y un temporizador de intervalos que funcionan solo en tu navegador, con campana suave y un registro que queda en este dispositivo.",
    "studio.mode.breath": "Guía de respiración", "studio.mode.routine": "Temporizador de rutina",
    "studio.pattern": "Patrón de respiración", "studio.duration": "Duración",
    "pattern.box": "Caja 4-4-4-4", "pattern.b478": "4-7-8", "pattern.resonance": "Resonancia 5,5",
    "dur.1": "1 min", "dur.3": "3 min", "dur.5": "5 min",
    "studio.start": "Empezar", "studio.pause": "Pausar", "studio.resume": "Reanudar", "studio.reset": "Reiniciar",
    "phase.prepare": "Prepárate", "phase.inhale": "Inhala", "phase.hold": "Retén", "phase.exhale": "Exhala",
    "phase.work": "Trabaja", "phase.rest": "Descansa", "phase.done": "Completo", "studio.ready": "Listo",
    "studio.cycle": "Ciclo {n} de {total}",
    "studio.breathNote": "Sigue el círculo: crece al inhalar, se sostiene y se encoge al exhalar.",
    "studio.routine.practice": "Práctica", "studio.routine.plan": "{rounds} rondas · {work}s trabajo · {rest}s descanso",
    "studio.routine.round": "Ronda {n} de {total}", "studio.routine.prepareNote": "Tres segundos para colocarte.",
    "studio.bell": "Campana suave",
    "studio.routineNote": "Cualquier práctica de movimiento puede hacerse en rondas cortas. Sigue el temporizador.",
    "checkin.title": "Registro de hoy", "checkin.streak": "Racha de {n} días", "checkin.streak0": "Tu racha empieza con una sesión hoy.",
    "checkin.today0": "Hoy todavía no hay nada registrado.", "checkin.todayN": "{n} hoy", "checkin.clear": "Borrar hoy",
    "checkin.note": "Se guarda solo en este navegador.", "checkin.toast": "Registrado. Bien hecho.", "checkin.min": "{n} min",
    "evidence.h2": "Lo que dice la investigación",
    "evidence.lead": "Solo se incluyen estudios verificados por DOI. Un estudio rara vez resuelve una pregunta: léelo como un mapa, no como una receta.",
    "evidence.disclaimer": "Esta app es educativa y no da consejo médico. Si estás embarazada, lesionada o en tratamiento, consulta a un profesional antes de una práctica nueva.",
    "evidence.open": "Leer en DOI",
    "footer.privacy": "Sin cuenta, sin servidor, sin rastreo. Todo lo que tocas se queda en este navegador.",
    "footer.note": "Información educativa, no consejo médico.",
    "footer.about": "Acerca de Atlas Mundial del Bienestar", "lang.label": "Idioma", "nojs": "Esta app necesita JavaScript."
  }
};

/* ------------------------------------------------------------------ */
/*  Icons                                                              */
/* ------------------------------------------------------------------ */
const svgWrap = (inner) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const ICONS = {
  yoga: svgWrap(`<circle cx="12" cy="4.6" r="1.9"/><path d="M12 6.5v3.2"/><path d="M5 10.5c2.2 1.6 4.6 1.6 7 0 2.4 1.6 4.8 1.6 7 0"/><path d="M6.2 19.2c2.2-2 3.9-3 5.8-3s3.6 1 5.8 3"/><path d="M8.5 16.4L12 17.6l3.5-1.2"/>`),
  pilates: svgWrap(`<path d="M3 19h18"/><circle cx="5.8" cy="15.4" r="1.7"/><path d="M7.5 15.5h5.2l4-6"/><path d="M12.7 15.5l3 3"/>`),
  running: svgWrap(`<circle cx="15.5" cy="4.6" r="1.9"/><path d="M13.6 7.8L11 13l3.2 2.2 1 5"/><path d="M11 13l-4 1.2 1 4"/><path d="M13.6 7.8l4.2 2.2"/>`),
  hiking: svgWrap(`<path d="M2.8 20l5.8-11 3.6 6.4 2.2-3.2 6.8 7.8z"/><circle cx="17.6" cy="5.2" r="1.6"/><path d="M5.5 20c2.5-3.4 5.6-5.2 9.4-5"/>`),
  tennis: svgWrap(`<circle cx="8.6" cy="8.6" r="4.9"/><path d="M12.2 12.2L18.8 18.8"/><path d="M6.8 6.8l3.6 3.6M10.4 6.8l-3.6 3.6"/><circle cx="18.6" cy="5.4" r="1.9"/>`),
  strength: svgWrap(`<path d="M4.5 9v6M7.2 7v10M16.8 7v10M19.5 9v6M7.2 12h9.6"/>`),
  alexander: svgWrap(`<circle cx="12" cy="4.4" r="1.9"/><path d="M12 6.5v9.8"/><path d="M7.6 9.6c1.7 2 3.1 2.6 4.4 2.6s2.7-.6 4.4-2.6"/><path d="M9 21l3-4.4 3 4.4"/><path d="M18.6 3.4l1.4 1.4-1.4 1.4M20 4.8h-3.2"/>`),
  feldenkrais: svgWrap(`<path d="M4.2 14.8c1.6-4.8 5.4-7.2 9-7.4"/><path d="M19.8 9.2c-1.6 4.8-5.4 7.2-9 7.4"/><path d="M15.8 3.8l3.6 5-5.2.8"/><path d="M8.2 20.2L4.6 15.2l5.2-.8"/><circle cx="12" cy="12" r="1.2"/>`),
  taichi: svgWrap(`<circle cx="12" cy="12" r="8.4"/><path d="M12 3.6a4.2 4.2 0 000 8.4 4.2 4.2 0 010 8.4"/><circle cx="12" cy="7.8" r="1.05" fill="currentColor" stroke="none"/><circle cx="12" cy="16.2" r="1.05" fill="currentColor" stroke="none"/>`),
  animalflow: svgWrap(`<path d="M4 15.4c.2-3.8 3-6 7-6h3.6c3 0 5 2 5 5v4.6"/><path d="M4 15.4v4.6M9 15.4v4.6M14.6 15.4v4.6M19.6 15.4v4.6"/><circle cx="20.2" cy="8.6" r="1.9"/><path d="M19.4 10.4l.8 1.6"/>`),
  nordic: svgWrap(`<circle cx="12.4" cy="4.6" r="1.9"/><path d="M12.4 7l-1.4 5.6 3 3"/><path d="M11 12.6l-3.2 4.6"/><path d="M12.4 7l3.8 2.8 1.8 2.2"/><path d="M5.6 7.6L6.8 20.4M18.4 7.6l-1.2 12.8"/>`),
  calisthenics: svgWrap(`<path d="M3 4h18"/><path d="M8 4v3.2M16 4v3.2"/><circle cx="12" cy="9.4" r="2"/><path d="M12 11.4v5l-2 4.2M12 16.4l2 4.2"/>`),
  box: svgWrap(`<rect x="4.6" y="4.6" width="14.8" height="14.8" rx="4"/><path d="M12 8v2M12 14v2M8 12h2M14 12h2"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>`),
  b478: svgWrap(`<path d="M14.8 3.8a7.2 7.2 0 107 9.4 6 6 0 01-7-9.4z"/><path d="M3.6 16.2c1.6-1 3.2-1 4.8 0s3.2 1 4.8 0"/><path d="M3.6 19.2c1.6-1 3.2-1 4.8 0s3.2 1 4.8 0"/>`),
  nidra: svgWrap(`<path d="M2.8 17.6h13.4"/><circle cx="5.4" cy="14.4" r="1.8"/><path d="M8.2 17.4v-2.6c2.4-1.4 4.8-1.4 7 0v2.6"/><path d="M19.2 4.4l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6z"/>`),
  forest: svgWrap(`<path d="M7 3.2l4 5.8H8l4 5.8H3l4-5.8H4z"/><path d="M16.8 5.6l3.4 4.8h-2.3l2.9 4.2h-7.8l2.9-4.2h-2.3z"/><path d="M7 14.8v5.4M16.8 14.6v5.6"/>`),
  bodyscan: svgWrap(`<circle cx="12" cy="4.8" r="2"/><path d="M12 6.8v6.4l-2.8 4-1.8 3M12 13.2l2.8 4 1.8 3"/><path d="M7.4 10.4h9.2"/><path d="M2.8 12h18.4" stroke-dasharray="2 2.6"/>`),
  pmr: svgWrap(`<path d="M4 19v-6.2c0-1.8 1.4-3.2 3.2-3.2h1.6l1.1-3.4h2.8c2.4 0 4.3 1.9 4.3 4.3v2.2c0 3.5-2.8 6.3-6.3 6.3z"/><path d="M9.9 9.8c1.6 1 2.3 2.5 2.3 4.2"/>`),
  uiSearch: svgWrap(`<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.4 4.4"/>`),
  uiClose: svgWrap(`<path d="M6 6l12 12M18 6L6 18"/>`),
  uiClock: svgWrap(`<circle cx="12" cy="12" r="8.2"/><path d="M12 7.4V12l3 2"/>`),
  uiArrow: svgWrap(`<path d="M4.5 12h15M13 5.5l6.5 6.5-6.5 6.5"/>`),
  uiBell: svgWrap(`<path d="M6 17v-6a6 6 0 1112 0v6l1.6 2.2H4.4z"/><path d="M10 20.6a2 2 0 004 0"/>`),
  uiInfo: svgWrap(`<circle cx="12" cy="12" r="8.4"/><path d="M12 11v5.2M12 7.6v.6"/>`)
};

/* ------------------------------------------------------------------ */
/*  State + helpers                                                    */
/* ------------------------------------------------------------------ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const byId = (id) => PRACTICES.find((p) => p.id === id);
const refById = (id) => REFS.find((r) => r.id === id);

function detectLang() {
  let saved = null;
  try { saved = localStorage.getItem("wwa.lang"); } catch (e) {}
  if (saved && UI[saved]) return saved;
  const n = (navigator.language || "en").toLowerCase();
  if (n.startsWith("ko")) return "ko";
  if (n.startsWith("ja")) return "ja";
  if (n.startsWith("es")) return "es";
  return "en";
}

let lang = detectLang();
const state = {
  tab: "atlas",
  cat: "all",
  concern: "all",
  query: "",
  detailId: null,
  matcher: { state: "neck", time: 15, place: "home", alt: 0 },
  studio: { mode: "breath", pattern: "box", minutes: 3, bell: true, routineId: "yoga" }
};

function t(key, vars) {
  let s = (UI[lang] && UI[lang][key]);
  if (s === undefined) s = UI.en[key];
  if (s === undefined) s = key;
  if (vars) for (const k in vars) s = s.split("{" + k + "}").join(String(vars[k]));
  return s;
}
function L(obj) { return (obj && obj[lang] !== undefined) ? obj[lang] : (obj ? obj.en : ""); }

function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function setText(el, v) { if (el && el.textContent !== v) el.textContent = v; }

/* ------------------------------------------------------------------ */
/*  Storage: check-in log                                              */
/* ------------------------------------------------------------------ */
const LOG_KEY = "wwa.log.v1";
function loadLog() { try { const v = JSON.parse(localStorage.getItem(LOG_KEY) || "{}"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } }
function saveLog(log) { try { localStorage.setItem(LOG_KEY, JSON.stringify(log)); } catch (e) {} }
function dateKey(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function todayKey() { return dateKey(new Date()); }
function addCheckin(item) {
  const log = loadLog();
  const k = todayKey();
  if (!log[k]) log[k] = [];
  log[k].push(Object.assign({ ts: Date.now() }, item));
  saveLog(log);
  renderCheckin();
  showToast(t("checkin.toast"));
}

function itemLabel(it) {
  if (it.pid && byId(it.pid)) return L(byId(it.pid).name);
  if (it.pattern) return t("pattern." + it.pattern);
  return it.label || "";
}

function renderCheckin() {
  const log = loadLog();
  const today = log[todayKey()] || [];
  // streak
  let d = new Date();
  const has = (dt) => (log[dateKey(dt)] || []).length > 0;
  if (!has(d)) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (has(d)) { streak++; d.setDate(d.getDate() - 1); }
  const sl = $("#streak-line"); if (sl) sl.textContent = streak > 0 ? t("checkin.streak", { n: streak }) : t("checkin.streak0");
  const tl = $("#today-line"); if (tl) tl.textContent = today.length > 0 ? t("checkin.todayN", { n: today.length }) : t("checkin.today0");
  const wd = $("#week-dots");
  if (wd) {
    let fmt;
    try { fmt = new Intl.DateTimeFormat(lang, { weekday: "short" }); } catch (e) { fmt = null; }
    let html = "";
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(); dt.setDate(dt.getDate() - i);
      const on = (log[dateKey(dt)] || []).length > 0;
      const label = fmt ? fmt.format(dt) : "";
      html += `<div class="day ${on ? "on" : ""} ${i === 0 ? "today" : ""}" title="${dateKey(dt)}"><span class="day-lbl">${esc(label)}</span><span class="day-dot" aria-hidden="true"></span></div>`;
    }
    wd.innerHTML = html;
  }
  const list = $("#checkin-list");
  if (list) {
    list.innerHTML = today.map((it) => `<li><span class="ci-name">${esc(itemLabel(it))}</span>${it.minutes ? `<span class="ci-min">${esc(t("checkin.min", { n: it.minutes }))}</span>` : ""}</li>`).join("");
  }
}

let toastTimer = 0;
function showToast(msg) {
  const el = $("#toast"); if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
}

/* ------------------------------------------------------------------ */
/*  Chrome: language + static strings                                  */
/* ------------------------------------------------------------------ */
function applyStaticText() {
  document.documentElement.lang = lang;
  document.title = t("title");
  $$("[data-i18n]").forEach((el) => { el.textContent = t(el.getAttribute("data-i18n")); });
  $$("[data-i18n-ph]").forEach((el) => { el.setAttribute("placeholder", t(el.getAttribute("data-i18n-ph"))); });
  $$("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria"))); });
  $$(".lang-btn").forEach((b) => { const on = b.getAttribute("data-lang") === lang; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
}

function setLang(next) {
  if (!UI[next]) return;
  lang = next;
  try { localStorage.setItem("wwa.lang", lang); } catch (e) {}
  applyStaticText();
  renderAtlas();
  if (state.detailId) { renderDetail(state.detailId); const c = $("#detail-close"); if (c) c.focus(); }
  renderMatcher();
  renderStudio();
  renderEvidence();
}

/* ------------------------------------------------------------------ */
/*  Tabs                                                               */
/* ------------------------------------------------------------------ */
function setTab(tab) {
  state.tab = tab;
  $$(".tab-btn").forEach((b) => {
    const on = b.getAttribute("data-tab") === tab;
    b.classList.toggle("active", on);
    b.setAttribute("aria-selected", on ? "true" : "false");
    b.setAttribute("tabindex", on ? "0" : "-1");
  });
  $$(".tab-panel").forEach((p) => { p.hidden = p.id !== "panel-" + tab; });
}

/* ------------------------------------------------------------------ */
/*  Atlas                                                              */
/* ------------------------------------------------------------------ */
function matchPractice(p) {
  if (state.cat !== "all" && p.cat !== state.cat) return false;
  if (state.concern !== "all" && p.tags.indexOf(state.concern) === -1) return false;
  const q = state.query.trim().toLowerCase();
  if (!q) return true;
  const parts = [];
  LANGS.forEach((l) => { parts.push(p.name[l] || "", p.origin[l] || "", (UI[l] && UI[l]["cat." + p.cat]) || ""); });
  parts.push(p.principle[lang] || "", p.principle.en || "");
  p.tags.forEach((tg) => { LANGS.forEach((l) => { parts.push((UI[l] && UI[l]["concern." + tg]) || ""); }); });
  return parts.join(" ").toLowerCase().indexOf(q) !== -1;
}

function cardHTML(p) {
  const tags = p.tags.map((tg) => `<span class="tag">${esc(t("concern." + tg))}</span>`).join("");
  return `<button class="card" type="button" data-id="${p.id}" aria-haspopup="dialog">
    <span class="card-top">
      <span class="card-ic">${ICONS[p.icon]}</span>
      <span class="cat-tag cat-${p.cat}">${esc(t("cat." + p.cat))}</span>
    </span>
    <span class="card-name">${esc(L(p.name))}</span>
    <span class="card-origin">${esc(L(p.origin))}</span>
    <span class="card-principle">${esc(L(p.principle))}</span>
    <span class="card-tags">${tags}</span>
    <span class="card-meta"><span class="meta-item">${ICONS.uiClock}${esc(t("card.min", { n: p.time }))}</span><span class="meta-item">${esc(t("diff." + p.diff))}</span></span>
  </button>`;
}

function renderAtlas() {
  const grid = $("#atlas-grid"); if (!grid) return;
  const list = PRACTICES.filter(matchPractice);
  grid.innerHTML = list.map(cardHTML).join("");
  const count = $("#atlas-count"); if (count) count.textContent = t("atlas.count", { shown: list.length, total: PRACTICES.length });
  const empty = $("#atlas-empty"); if (empty) empty.hidden = list.length !== 0;
  $$("#category-chips .chip").forEach((c) => { const on = c.getAttribute("data-cat") === state.cat; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on ? "true" : "false"); });
  $$("#concern-chips .chip").forEach((c) => { const on = c.getAttribute("data-concern") === state.concern; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on ? "true" : "false"); });
  const search = $("#atlas-search"); if (search && search.value !== state.query) search.value = state.query;
}

/* ------------------------------------------------------------------ */
/*  Detail modal                                                       */
/* ------------------------------------------------------------------ */
let detailReturnFocus = null;

function refLine(ref) {
  return `<li class="detail-ref"><span class="ref-cite">${esc(ref.cite)} · <em>${esc(ref.journal)}</em></span><span class="ref-note">${esc(L(ref.note))}</span><a class="doi-link" href="https://doi.org/${esc(ref.doi)}" target="_blank" rel="noopener">${esc(ref.doi)} ${ICONS.uiArrow}</a></li>`;
}

function renderDetail(id) {
  const p = byId(id); if (!p) return;
  const panel = $("#detail-panel"); if (!panel) return;
  const steps = L(p.steps).map((s, i) => `<li><span class="step-num" aria-hidden="true">${i + 1}</span><span class="step-text"><strong>${esc(s.t)}</strong><span>${esc(s.d)}</span></span></li>`).join("");
  const benefits = L(p.benefits).map((b) => `<li>${esc(b)}</li>`).join("");
  const refs = p.evidence.map((rid) => refById(rid)).filter(Boolean).map(refLine).join("");
  panel.innerHTML = `
    <button class="icon-btn detail-close" id="detail-close" type="button" aria-label="${esc(t("detail.close"))}">${ICONS.uiClose}</button>
    <p class="cat-tag cat-${p.cat}">${esc(t("cat." + p.cat))}</p>
    <h2 id="detail-title">${esc(L(p.name))}</h2>
    <p class="detail-origin">${esc(L(p.origin))} <span class="dot-sep" aria-hidden="true">·</span> ${esc(t("diff." + p.diff))} <span class="dot-sep" aria-hidden="true">·</span> ${esc(t("card.min", { n: p.time }))}</p>
    <div class="detail-tags">${p.tags.map((tg) => `<span class="tag">${esc(t("concern." + tg))}</span>`).join("")}</div>
    <section class="detail-sec"><h3>${esc(t("detail.principle"))}</h3><p>${esc(L(p.principle))}</p></section>
    <section class="detail-sec"><h3>${esc(t("detail.benefits"))}</h3><ul class="benefit-list">${benefits}</ul></section>
    <section class="detail-sec"><h3>${esc(t("detail.steps"))}</h3><ol class="steps">${steps}</ol></section>
    <section class="detail-sec detail-prep"><h3>${esc(t("detail.equipment"))}</h3><p>${esc(L(p.equipment))}</p></section>
    <section class="detail-sec caution-box"><h3>${esc(t("detail.caution"))}</h3><p>${esc(L(p.caution))}</p></section>
    <section class="detail-sec"><h3>${esc(t("detail.evidence"))}</h3><ul class="detail-refs">${refs}</ul></section>
    <div class="detail-actions">
      <button class="btn btn-primary" id="detail-studio-btn" type="button">${esc(t("detail.studio"))}</button>
      <button class="btn btn-secondary" id="detail-checkin-btn" type="button">${esc(t("detail.checkin"))}</button>
    </div>`;
}

function openDetail(id) {
  const p = byId(id); if (!p) return;
  state.detailId = id;
  detailReturnFocus = document.activeElement;
  renderDetail(id);
  const modal = $("#detail-modal");
  modal.hidden = false;
  document.body.classList.add("modal-open");
  const close = $("#detail-close"); if (close) close.focus();
}

function closeDetail() {
  if (!state.detailId) return;
  state.detailId = null;
  const modal = $("#detail-modal");
  modal.hidden = true;
  document.body.classList.remove("modal-open");
  if (detailReturnFocus && detailReturnFocus.focus) detailReturnFocus.focus();
  detailReturnFocus = null;
}

/* ------------------------------------------------------------------ */
/*  Matcher                                                            */
/* ------------------------------------------------------------------ */
const TIME_MIN = { 5: 5, 15: 15, 30: 30 };
const SECONDARY = { neck: ["focus", "stress"], stress: ["sleep", "focus"], sleep: ["stress", "neck"], energy: ["focus", "stress"] };

function scoreFor(p, m) {
  let s = 0;
  if (p.tags.indexOf(m.state) !== -1) s += 10;
  if (p.places.indexOf(m.place) !== -1) s += 6; else s -= 5;
  const T = TIME_MIN[m.time];
  if (p.time <= T) s += 4; else if (p.time <= T * 2) s += 1; else s -= 2;
  (SECONDARY[m.state] || []).forEach((sec) => { if (p.tags.indexOf(sec) !== -1) s += 2; });
  return s;
}

function pickFor(cat, m, alt) {
  const ranked = PRACTICES.filter((p) => p.cat === cat)
    .map((p, i) => ({ p, i, s: scoreFor(p, m) }))
    .sort((a, b) => (b.s - a.s) || (a.p.time - b.p.time) || (a.i - b.i))
    .map((x) => x.p);
  const usable = ranked.slice(0, Math.min(3, ranked.length));
  return usable[alt % usable.length];
}

function renderMatcher() {
  const wrap = $("#matcher-result"); if (!wrap) return;
  const m = state.matcher;
  const picks = [pickFor("popular", m, m.alt), pickFor("somatic", m, m.alt), pickFor("mental", m, m.alt)];
  const cols = ["matcher.col1", "matcher.col2", "matcher.col3"];
  const rows = picks.map((p, i) => `
    <div class="pick" data-pick="${p.id}" data-cat="${p.cat}">
      <div class="pick-body">
        <span class="pick-col">${esc(t(cols[i]))}</span>
        <span class="pick-name">${esc(L(p.name))}</span>
        <span class="pick-why">${esc(t("matcher.why", { tag: t("concern." + m.state), place: t("place." + m.place) }))}</span>
      </div>
      <div class="pick-actions">
        <button class="link-btn" type="button" data-start-studio="${p.id}">${esc(t("matcher.studio"))} ${ICONS.uiArrow}</button>
        <button class="ghost-btn" type="button" data-log-pid="${p.id}">${esc(t("matcher.checkin"))}</button>
      </div>
    </div>`).join("");
  wrap.innerHTML = `
    <p class="result-kicker">${esc(t("matcher.resultTitle"))}</p>
    <p class="result-total">${esc(t("matcher.total", { time: t("time." + m.time) }))}</p>
    <div class="pick-list">${rows}</div>
    <button class="btn btn-secondary shuffle-btn" id="matcher-reshuffle" type="button">${esc(t("matcher.shuffle"))}</button>`;
  $$('input[name="m-state"]').forEach((r) => { r.checked = r.value === m.state; });
  $$('input[name="m-time"]').forEach((r) => { r.checked = Number(r.value) === m.time; });
  $$('input[name="m-place"]').forEach((r) => { r.checked = r.value === m.place; });
}

/* ------------------------------------------------------------------ */
/*  Studio — breathing guide                                           */
/* ------------------------------------------------------------------ */
const PATTERNS = {
  box: { cycle: 16, phases: [["inhale", 4], ["hold", 4], ["exhale", 4], ["hold", 4]] },
  b478: { cycle: 19, phases: [["inhale", 4], ["hold", 7], ["exhale", 8]] },
  resonance: { cycle: 11, phases: [["inhale", 5.5], ["exhale", 5.5]] }
};
const br = { running: false, paused: false, elapsed: 0, total: 180, lastTs: 0, raf: 0, phase: "ready", cycleIdx: 0, totalCycles: 0 };

let audioCtx = null;
function bell(kind) {
  if (!state.studio.bell) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;
    const freqs = kind === "end" ? [523.25, 659.25] : kind === "start" ? [523.25] : [440];
    freqs.forEach((f, i) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      const t0 = now + i * 0.12;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(kind === "tick" ? 0.035 : 0.12, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (kind === "tick" ? 0.4 : 1.6));
      o.connect(g).connect(audioCtx.destination);
      o.start(t0); o.stop(t0 + 1.8);
    });
  } catch (e) {}
}

function setRing(scale) {
  const ring = $("#breath-ring"); if (!ring) return;
  ring.setAttribute("r", (58 + 46 * Math.max(0, Math.min(1, scale))).toFixed(1));
}

function breathPhaseAt(pos) {
  const pat = PATTERNS[state.studio.pattern];
  let acc = 0;
  for (let i = 0; i < pat.phases.length; i++) {
    const key = pat.phases[i][0], dur = pat.phases[i][1];
    if (pos < acc + dur) return { key, dur, local: pos - acc, idx: i };
    acc += dur;
  }
  return { key: pat.phases[0][0], dur: pat.phases[0][1], local: 0, idx: 0 };
}

function updateBreathFrame() {
  const pat = PATTERNS[state.studio.pattern];
  const pos = br.elapsed % pat.cycle;
  const ph = breathPhaseAt(pos);
  const remain = ph.dur - ph.local;
  const p = ph.local / ph.dur;
  const REST = 0.36;
  let scale = REST;
  if (ph.key === "inhale") scale = REST + (1 - REST) * p;
  else if (ph.key === "exhale") scale = 1 - (1 - REST) * p;
  else scale = (ph.idx === 1) ? 1 : REST; // hold after inhale / hold after exhale
  setRing(scale);
  const vis = $("#breath-visual"); if (vis) vis.setAttribute("data-phase", ph.key);
  setText($("#breath-phase"), t("phase." + ph.key));
  setText($("#breath-count"), String(Math.max(1, Math.ceil(remain))));
  const cyc = Math.floor(br.elapsed / pat.cycle);
  setText($("#breath-cycle"), t("studio.cycle", { n: Math.min(cyc + 1, br.totalCycles), total: br.totalCycles }));
}

function syncBreathText() {
  if (br.elapsed > 0 && br.elapsed < br.total && br.total > 0) { updateBreathFrame(); return; }
  const done = br.total > 0 && br.elapsed >= br.total;
  const vis = $("#breath-visual"); if (vis) vis.setAttribute("data-phase", done ? "done" : "ready");
  setText($("#breath-phase"), done ? t("phase.done") : t("studio.ready"));
  setText($("#breath-count"), done ? String(br.totalCycles) : "—");
  setText($("#breath-cycle"), done ? t("studio.cycle", { n: br.totalCycles, total: br.totalCycles }) : "");
  setRing(0.36);
}

function breathLoop(ts) {
  if (!br.running || br.paused) return;
  if (!br.lastTs) br.lastTs = ts;
  const dt = Math.min(0.25, (ts - br.lastTs) / 1000);
  br.lastTs = ts;
  br.elapsed += dt;
  if (br.elapsed >= br.total) { finishBreath(); return; }
  updateBreathFrame();
  br.raf = requestAnimationFrame(breathLoop);
}

function startBreath() {
  if (br.running && !br.paused) { // pause
    br.paused = true;
    cancelAnimationFrame(br.raf);
    updateBreathButtons();
    return;
  }
  if (!br.running && br.elapsed === 0) {
    const pat = PATTERNS[state.studio.pattern];
    br.total = state.studio.minutes * 60;
    br.totalCycles = Math.max(1, Math.floor(br.total / pat.cycle));
    br.elapsed = 0;
    bell("start");
  }
  br.running = true; br.paused = false; br.lastTs = 0;
  updateBreathButtons();
  updateBreathFrame();
  br.raf = requestAnimationFrame(breathLoop);
}

function finishBreath() {
  cancelAnimationFrame(br.raf);
  br.running = false; br.paused = false;
  const pat = PATTERNS[state.studio.pattern];
  br.elapsed = br.total;
  setRing(0.36);
  const vis = $("#breath-visual"); if (vis) vis.setAttribute("data-phase", "done");
  setText($("#breath-phase"), t("phase.done"));
  setText($("#breath-count"), String(br.totalCycles));
  setText($("#breath-cycle"), t("studio.cycle", { n: br.totalCycles, total: br.totalCycles }));
  bell("end");
  updateBreathButtons();
  addCheckin({ type: "breath", pattern: state.studio.pattern, minutes: state.studio.minutes });
}

function resetBreath(silent) {
  cancelAnimationFrame(br.raf);
  br.running = false; br.paused = false; br.elapsed = 0; br.lastTs = 0;
  setRing(0.36);
  const vis = $("#breath-visual"); if (vis) vis.setAttribute("data-phase", "ready");
  setText($("#breath-phase"), t("studio.ready"));
  setText($("#breath-count"), "—");
  setText($("#breath-cycle"), "");
  if (!silent) updateBreathButtons();
}

function updateBreathButtons() {
  const b = $("#breath-start"); if (!b) return;
  setText(b, (!br.running) ? t("studio.start") : (br.paused ? t("studio.resume") : t("studio.pause")));
  b.setAttribute("aria-pressed", br.running && !br.paused ? "true" : "false");
}

/* ------------------------------------------------------------------ */
/*  Studio — routine timer                                             */
/* ------------------------------------------------------------------ */
const rt = { running: false, paused: false, phase: "idle", remain: 0, round: 1, rounds: 3, work: 45, rest: 15, lastTs: 0, raf: 0, total: 1, elapsed: 0, pid: "yoga" };

function routinePractice() { return byId(state.studio.routineId) || PRACTICES[0]; }

function routinePlan() {
  const p = routinePractice();
  return { work: p.studio.work || 30, rest: p.studio.rest || 15, rounds: p.studio.rounds || 3 };
}

function routineTotal() { return (rt.work + rt.rest) * rt.rounds - rt.rest; }

function updateRoutineUI() {
  const tm = $("#routine-time");
  const vis = $("#routine-visual"); if (vis) vis.setAttribute("data-phase", rt.phase);
  setText($("#routine-phase"), rt.phase === "idle" ? t("studio.ready") : t("phase." + rt.phase));
  if (tm) {
    const s = Math.max(0, Math.ceil(rt.remain));
    setText(tm, String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"));
  }
  setText($("#routine-round"), rt.phase === "idle" ? "" : t("studio.routine.round", { n: rt.round, total: rt.rounds }));
  const bar = $("#routine-bar"); if (bar) {
    const total = routineTotal();
    const pct = rt.phase === "idle" ? 0 : Math.max(0, Math.min(100, (rt.elapsed / total) * 100));
    bar.style.width = pct.toFixed(1) + "%";
  }
  const btn = $("#routine-start"); if (btn) {
    setText(btn, (!rt.running) ? t("studio.start") : (rt.paused ? t("studio.resume") : t("studio.pause")));
    btn.setAttribute("aria-pressed", rt.running && !rt.paused ? "true" : "false");
  }
  setText($("#routine-note"), rt.phase === "prepare" ? t("studio.routine.prepareNote") : t("studio.routineNote"));
}

function resetRoutine(silent) {
  cancelAnimationFrame(rt.raf);
  const plan = routinePlan();
  rt.running = false; rt.paused = false; rt.phase = "idle"; rt.remain = 0; rt.round = 1;
  rt.work = plan.work; rt.rest = plan.rest; rt.rounds = plan.rounds;
  rt.elapsed = 0; rt.lastTs = 0; rt.pid = state.studio.routineId;
  if (!silent) updateRoutineUI();
}

function startRoutine() {
  if (rt.running && !rt.paused) { rt.paused = true; cancelAnimationFrame(rt.raf); updateRoutineUI(); return; }
  if (!rt.running) {
    const plan = routinePlan();
    const fresh = rt.phase === "idle";
    if (fresh) {
      rt.work = plan.work; rt.rest = plan.rest; rt.rounds = plan.rounds; rt.round = 1; rt.elapsed = 0; rt.pid = state.studio.routineId;
      rt.phase = "prepare"; rt.remain = 3; rt.total = routineTotal();
      bell("start");
    }
    rt.running = true; rt.paused = false; rt.lastTs = 0;
    updateRoutineUI();
    rt.raf = requestAnimationFrame(routineLoop);
    return;
  }
  rt.paused = false; rt.lastTs = 0; updateRoutineUI();
  rt.raf = requestAnimationFrame(routineLoop);
}

function routineLoop(ts) {
  if (!rt.running || rt.paused) return;
  if (!rt.lastTs) rt.lastTs = ts;
  const dt = Math.min(0.25, (ts - rt.lastTs) / 1000);
  rt.lastTs = ts;
  rt.remain -= dt;
  if (rt.phase !== "prepare") rt.elapsed += dt;
  if (rt.remain <= 0) {
    if (rt.phase === "prepare") { rt.phase = "work"; rt.remain = rt.work; bell("tick"); }
    else if (rt.phase === "work") {
      if (rt.round < rt.rounds) { rt.phase = "rest"; rt.remain = rt.rest; bell("tick"); }
      else { finishRoutine(); return; }
    } else if (rt.phase === "rest") { rt.round += 1; rt.phase = "work"; rt.remain = rt.work; bell("tick"); }
  }
  updateRoutineUI();
  rt.raf = requestAnimationFrame(routineLoop);
}

function finishRoutine() {
  cancelAnimationFrame(rt.raf);
  rt.running = false; rt.paused = false; rt.phase = "done"; rt.remain = 0; rt.elapsed = rt.total;
  updateRoutineUI();
  bell("end");
  const mins = Math.max(1, Math.round(routineTotal() / 60));
  addCheckin({ type: "routine", pid: rt.pid, minutes: mins });
}

function renderStudio() {
  $$("#studio-mode .seg-btn").forEach((b) => { const on = b.getAttribute("data-studio-mode") === state.studio.mode; b.classList.toggle("active", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
  const bp = $("#studio-breath"), rp = $("#studio-routine");
  if (bp) bp.hidden = state.studio.mode !== "breath";
  if (rp) rp.hidden = state.studio.mode !== "routine";

  $$("#breath-patterns .chip").forEach((c) => { const on = c.getAttribute("data-pattern") === state.studio.pattern; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on ? "true" : "false"); });
  $$("#breath-durations .chip").forEach((c) => { const on = Number(c.getAttribute("data-min")) === state.studio.minutes; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on ? "true" : "false"); });
  const bellBox = $("#bell-toggle"); if (bellBox) bellBox.checked = !!state.studio.bell;

  const sel = $("#routine-select");
  if (sel) {
    const opts = PRACTICES.filter((p) => p.studio.type === "routine");
    sel.innerHTML = opts.map((p) => `<option value="${p.id}">${esc(L(p.name))}</option>`).join("");
    sel.value = state.studio.routineId;
  }
  const plan = routinePlan();
  const rdesc = $("#routine-desc"); if (rdesc) rdesc.textContent = t("studio.routine.plan", { rounds: plan.rounds, work: plan.work, rest: plan.rest });

  updateBreathButtons();
  syncBreathText();
  updateRoutineUI();
  renderCheckin();
}

function openInStudio(pid) {
  const p = byId(pid); if (!p) return;
  closeDetail();
  if (p.studio.type === "breath") {
    state.studio.mode = "breath";
    state.studio.pattern = p.studio.pattern;
    resetBreath(true);
  } else {
    state.studio.mode = "routine";
    state.studio.routineId = p.id;
    resetRoutine(true);
  }
  setTab("studio");
  renderStudio();
  const panel = $("#panel-studio");
  if (panel) {
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    panel.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }
  const target = p.studio.type === "breath" ? $("#breath-start") : $("#routine-start");
  if (target) target.focus({ preventScroll: true });
}

/* ------------------------------------------------------------------ */
/*  Evidence                                                           */
/* ------------------------------------------------------------------ */
function renderEvidence() {
  const wrap = $("#evidence-list"); if (!wrap) return;
  const groups = [
    { cat: "popular", label: "cat.popular" },
    { cat: "somatic", label: "cat.somatic" },
    { cat: "mental", label: "cat.mental" }
  ];
  wrap.innerHTML = groups.map((g) => {
    const refs = REFS.filter((r) => r.cat === g.cat);
    return `<section class="ev-group"><h3 class="ev-group-title">${esc(t(g.label))}<span class="ev-count">${refs.length}</span></h3>
      <div class="ev-list">${refs.map((r) => `<article class="ref" data-ref="${r.id}">
        <p class="ref-head"><strong>${esc(r.cite)}</strong><span class="ref-journal">${esc(r.journal)}</span></p>
        <p class="ref-title">${esc(r.title)}</p>
        <p class="ref-note">${esc(L(r.note))}</p>
        <a class="doi-link" href="https://doi.org/${esc(r.doi)}" target="_blank" rel="noopener">${esc(t("evidence.open"))} · ${esc(r.doi)} ${ICONS.uiArrow}</a>
      </article>`).join("")}</div></section>`;
  }).join("");
}

/* ------------------------------------------------------------------ */
/*  Events                                                             */
/* ------------------------------------------------------------------ */
function bindEvents() {
  // matcher form should never reload the page
  const mf = $("#matcher-form"); if (mf) mf.addEventListener("submit", (e) => e.preventDefault());

  // language chips
  document.addEventListener("click", (e) => {
    const lb = e.target.closest && e.target.closest(".lang-btn");
    if (lb) { setLang(lb.getAttribute("data-lang")); return; }
  });

  // tabs
  $$(".tab-btn").forEach((b) => {
    b.addEventListener("click", () => setTab(b.getAttribute("data-tab")));
    b.addEventListener("keydown", (e) => {
      const btns = $$(".tab-btn");
      const i = btns.indexOf(b);
      let ni = -1;
      if (e.key === "ArrowRight") ni = (i + 1) % btns.length;
      if (e.key === "ArrowLeft") ni = (i - 1 + btns.length) % btns.length;
      if (e.key === "Home") ni = 0;
      if (e.key === "End") ni = btns.length - 1;
      if (ni >= 0) { e.preventDefault(); btns[ni].focus(); setTab(btns[ni].getAttribute("data-tab")); }
    });
  });

  // atlas filters
  $("#atlas-search").addEventListener("input", (e) => { state.query = e.target.value; renderAtlas(); });
  $("#category-chips").addEventListener("click", (e) => {
    const c = e.target.closest(".chip"); if (!c) return;
    state.cat = c.getAttribute("data-cat"); renderAtlas();
  });
  $("#concern-chips").addEventListener("click", (e) => {
    const c = e.target.closest(".chip"); if (!c) return;
    const v = c.getAttribute("data-concern");
    state.concern = state.concern === v ? "all" : v; renderAtlas();
  });
  $("#atlas-clear").addEventListener("click", () => { state.cat = "all"; state.concern = "all"; state.query = ""; renderAtlas(); });
  $("#atlas-grid").addEventListener("click", (e) => {
    const c = e.target.closest(".card"); if (!c) return;
    openDetail(c.getAttribute("data-id"));
  });

  // modal
  const modal = $("#detail-modal");
  modal.addEventListener("click", (e) => {
    if (e.target === modal) { closeDetail(); return; }
    if (e.target.closest("#detail-close")) { closeDetail(); return; }
    if (e.target.closest("#detail-studio-btn")) { if (state.detailId) openInStudio(state.detailId); return; }
    if (e.target.closest("#detail-checkin-btn")) {
      const id = state.detailId; if (!id) return;
      const p = byId(id);
      addCheckin({ type: "mark", pid: id });
      const btn = $("#detail-checkin-btn");
      if (btn) { btn.textContent = t("detail.done"); btn.disabled = true; }
      if (p) bell("tick");
      return;
    }
  });
  document.addEventListener("keydown", (e) => {
    if (!state.detailId) return;
    if (e.key === "Escape") { closeDetail(); return; }
    if (e.key === "Tab") {
      const panel = $("#detail-panel");
      const f = $$('button, a[href], select, input, [tabindex]:not([tabindex="-1"])', panel).filter((el) => !el.disabled && el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // matcher radios
  $$('input[name="m-state"]').forEach((r) => r.addEventListener("change", () => { if (r.checked) { state.matcher.state = r.value; state.matcher.alt = 0; renderMatcher(); } }));
  $$('input[name="m-time"]').forEach((r) => r.addEventListener("change", () => { if (r.checked) { state.matcher.time = Number(r.value); state.matcher.alt = 0; renderMatcher(); } }));
  $$('input[name="m-place"]').forEach((r) => r.addEventListener("change", () => { if (r.checked) { state.matcher.place = r.value; state.matcher.alt = 0; renderMatcher(); } }));
  $("#matcher-result").addEventListener("click", (e) => {
    const start = e.target.closest("[data-start-studio]");
    if (start) { openInStudio(start.getAttribute("data-start-studio")); return; }
    const log = e.target.closest("[data-log-pid]");
    if (log) { addCheckin({ type: "mark", pid: log.getAttribute("data-log-pid") }); bell("tick"); return; }
    if (e.target.closest("#matcher-reshuffle")) { state.matcher.alt += 1; renderMatcher(); }
  });

  // studio mode
  $("#studio-mode").addEventListener("click", (e) => {
    const b = e.target.closest(".seg-btn"); if (!b) return;
    state.studio.mode = b.getAttribute("data-studio-mode");
    renderStudio();
  });
  $("#breath-patterns").addEventListener("click", (e) => {
    const c = e.target.closest(".chip"); if (!c) return;
    state.studio.pattern = c.getAttribute("data-pattern");
    resetBreath(true);
    renderStudio();
  });
  $("#breath-durations").addEventListener("click", (e) => {
    const c = e.target.closest(".chip"); if (!c) return;
    state.studio.minutes = Number(c.getAttribute("data-min"));
    resetBreath(true);
    renderStudio();
  });
  $("#breath-start").addEventListener("click", startBreath);
  $("#breath-reset").addEventListener("click", () => { resetBreath(); });
  $("#bell-toggle").addEventListener("change", (e) => { state.studio.bell = e.target.checked; });
  $("#routine-select").addEventListener("change", (e) => {
    state.studio.routineId = e.target.value;
    resetRoutine(true);
    renderStudio();
  });
  $("#routine-start").addEventListener("click", startRoutine);
  $("#routine-reset").addEventListener("click", () => { resetRoutine(); });
  $("#checkin-clear").addEventListener("click", () => {
    const log = loadLog();
    delete log[todayKey()];
    saveLog(log);
    renderCheckin();
  });

  // hero CTA / inline "start" buttons
  $$("[data-open-studio]").forEach((b) => b.addEventListener("click", () => openInStudio(b.getAttribute("data-open-studio"))));
  $$("[data-goto-tab]").forEach((b) => b.addEventListener("click", () => { setTab(b.getAttribute("data-goto-tab")); window.scrollTo({ top: 0, behavior: "auto" }); }));
}

/* ------------------------------------------------------------------ */
/*  Init                                                               */
/* ------------------------------------------------------------------ */
function init() {
  applyStaticText();
  bindEvents();
  setTab("atlas");
  renderAtlas();
  renderMatcher();
  resetBreath(true);
  resetRoutine(true);
  renderStudio();
  renderEvidence();
  renderCheckin();
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }
  window.__wwa = {
    version: VERSION,
    langs: LANGS,
    getLang: () => lang,
    getState: () => JSON.parse(JSON.stringify(state)),
    practices: PRACTICES,
    refs: REFS
  };
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
