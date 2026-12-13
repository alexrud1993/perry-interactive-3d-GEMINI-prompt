export type EvidenceStatus = "verified" | "reconstructed" | "conceptual" | "unknown";

export type EquipmentCategory =
  | "intake"
  | "cleaning"
  | "dryer"
  | "air"
  | "transport"
  | "storage"
  | "loadout"
  | "control"
  | "structure";

export interface LocalizedText {
  uk: string;
  en: string;
}

export interface EquipmentSpec {
  label: LocalizedText;
  value: LocalizedText;
}

export interface EquipmentItem {
  id: string;
  name: LocalizedText;
  category: EquipmentCategory;
  description: LocalizedText;
  function: LocalizedText;
  specs?: EquipmentSpec[];
  evidenceStatus: EvidenceStatus;
  sourceNotes: LocalizedText[];
  parentId?: string;
  isContext?: boolean;
  modelPath?: string;
}

export const EQUIPMENT_ITEMS: EquipmentItem[] = [
  {
    id: "IN-01",
    name: {
      uk: "Крита механізована завальна яма",
      en: "Covered Mechanical Grain Intake Pit",
    },
    category: "intake",
    isContext: true,
    description: {
      uk: "Самоскид або зерновоз заїжджає під навіс і вивантажує вологе зерно крізь решітку у приймальний бункер. Механізований скребковий транспортер подає зерно без глибокого заглиблення фундаменту.",
      en: "A grain truck drives under the canopy and tips wet grain through the intake grid; a Perry mechanical reception chain-and-flight conveyor meters grain smoothly into the line.",
    },
    function: {
      uk: "Швидке приймання автотранспорту та дозована подача на попереднє очищення й норію сирого зерна.",
      en: "Fast vehicle reception and metered feeding to pre-cleaning and the wet-grain elevator.",
    },
    specs: [
      {
        label: { uk: "Лінійка Perry", en: "Perry Range" },
        value: { uk: "60 – 750+ т/год", en: "60 – 750+ t/h" },
      },
      {
        label: { uk: "Тип приймання", en: "Intake Type" },
        value: { uk: "Механізований бункер / траншея", en: "Mechanical Hopper / Trench" },
      },
    ],
    evidenceStatus: "reconstructed",
    sourceNotes: [
      {
        uk: "Механізовані приймальні бункери Perry (Mechanical Reception Hoppers & Trench Intake Conveyors) підтверджені брошурами Perry (стор. 23) та Case Studies (стор. 8, 22).",
        en: "Perry Mechanical Reception Hoppers & Trench Intake Conveyors verified in Perry brochure (p. 23) and Case Studies (pp. 8, 22).",
      },
    ],
  },
  {
    id: "ASP-01",
    name: {
      uk: "Аспіратор попереднього очищення Perry AC-60",
      en: "Perry AC-60 Pre-Cleaning Aspirator & Cyclone",
    },
    category: "cleaning",
    isContext: true,
    description: {
      uk: "Відділяє пил, полову, лушпиння та легкі домішки потоком повітря з циклоном перед подачею у сушарку — підвищує натуру зерна та захищає шахту від займання на соняшнику, ріпаку й сої.",
      en: "Removes dust, chaff, husks, and light impurities via cross-flow air & cyclone before the dryer — improving bulk density and fire safety on oilseeds and pulses.",
    },
    function: {
      uk: "Повітряне попереднє очищення потоком 60 т/год (AC-60; старша модель AC-150 — до 150 т/год з інверторним вентилятором 22 кВт) та оглядовим вікном із полікарбонату.",
      en: "Gravity cross-flow air pre-cleaning at 60 t/h (AC-60; AC-150 up to 150 t/h with 22 kW VFD fan) with polycarbonate inspection window.",
    },
    specs: [
      {
        label: { uk: "Продуктивність AC-60", en: "AC-60 Capacity" },
        value: { uk: "60 т/год (AC-150: до 150 т/год)", en: "60 t/h (AC-150: up to 150 t/h)" },
      },
      {
        label: { uk: "Комплектація", en: "Configuration" },
        value: { uk: "Оцинк. корпус + циклон пилу", en: "Galvanized body + dust cyclone" },
      },
    ],
    evidenceStatus: "verified",
    sourceNotes: [
      {
        uk: "Підтверджено кейсом Шостак (perry.in.ua) та Perry Customer Case Studies (стор. 6 AC150 22 кВт, стор. 10 AC60 60 tph з циклоном).",
        en: "Verified via Shostak case (perry.in.ua) and Perry Customer Case Studies (p. 6 AC150 22 kW, p. 10 AC60 60 tph with cyclone).",
      },
    ],
  },
  {
    id: "DRY-01",
    name: {
      uk: "Вулична шахтна зерносушарка Perry серії Savannah (S219)",
      en: "Outdoor Perry Savannah S-Series Grain Dryer (S219)",
    },
    category: "dryer",
    description: {
      uk: "Центральний агрегат комплексу у вуличному оцинкованому виконанні (стандарти BS6399 / BS5950). Безполичкова шахта зі сталі 1,6 мм із конусними коробами, верхнім буфером, зоною сушіння (~70–75%), зоною охолодження (~25–30%) та пневматичним шиберним вивантаженням на рівній бетонній плиті.",
      en: "Core outdoor galvanized unit built to BS6399 & BS5950. Features a 1.6 mm ledge-free column with tapered air ducts, top reserve buffer, ~70–75% drying & ~25–30% cooling zones, and pneumatic shutter discharge on a flat concrete pad.",
    },
    function: {
      uk: "Безперервне потокове сушіння зернових, кукурудзи, соняшнику, ріпаку та сої. Натисніть «Відкрити 3D-розріз цієї сушарки →», щоб роздивитися рух зерна й повітря всередині шахти.",
      en: "Continuous mixed-flow drying of cereals, maize, sunflower, oilseed rape, and soya. Click 'Open 3D Cutaway of This Dryer →' to inspect internal grain and air flows.",
    },
    specs: [
      {
        label: { uk: "Референс S219 / Серія S", en: "S219 Ref / S-Series" },
        value: { uk: "30 т/год (лінійка 5–150 т/год)", en: "30 t/h (range 5–150 t/h)" },
      },
      {
        label: { uk: "Висота 19 зон / Глибина", en: "19-Zone Height / Depth" },
        value: { uk: "13 443 мм / 5 513 мм", en: "13,443 mm / 5,513 mm" },
      },
      {
        label: { uk: "Вивантаження", en: "Discharge" },
        value: { uk: "Пневмошибери (бронз. втулки)", en: "Pneumatic Shutters (Bronze)" },
      },
      {
        label: { uk: "Економія та пил", en: "Energy & Dust" },
        value: { uk: "Рециркуляція / CentriKleen 95%", en: "Recirculation / CentriKleen 95%" },
      },
    ],
    evidenceStatus: "verified",
    sourceNotes: [
      {
        uk: "Конструктив і табличні габарити серії Savannah підтверджені офіційними брошурами Perry (стор. 3, 5, 13, 15, 17–19) та кейсом Шостак S219.",
        en: "Savannah Series architecture and dimensional matrix verified in official Perry brochures (pp. 3, 5, 13, 15, 17–19) and Shostak S219 case.",
      },
    ],
  },
  {
    id: "DRY-01-BUF",
    name: {
      uk: "Верхня буферна секція",
      en: "Upper Buffer / Reserve Section",
    },
    category: "dryer",
    parentId: "DRY-01",
    description: {
      uk: "Резервна камера у верхній частині сушарки перед зоною сушіння.",
      en: "Top reserve grain chamber above the main drying shaft.",
    },
    function: {
      uk: "Тримає постійний запас вологого зерна й вирівнює потік по всій ширині шахти.",
      en: "Maintains a steady grain head and distributes flow evenly across the shaft.",
    },
    evidenceStatus: "reconstructed",
    sourceNotes: [
      {
        uk: "Принцип буферної секції підтверджений описом серії S на perry.in.ua.",
        en: "Top buffer function confirmed by perry.in.ua S-series description.",
      },
    ],
  },
  {
    id: "DRY-01-DRY",
    name: {
      uk: "Основна секція сушіння",
      en: "Main Drying Section",
    },
    category: "dryer",
    parentId: "DRY-01",
    description: {
      uk: "Верхня активна частина шахти (орієнтир серії S: ~70–75% висоти), де тепле повітря проходить крізь шар зерна.",
      en: "Upper active shaft (~70–75% of height at S-series level) where heated air passes through the grain bed.",
    },
    function: {
      uk: "Рівномірно знімає вологу без локальних перегрівів завдяки гладкій шахті без виступів.",
      en: "Extracts moisture evenly without hot spots through a snag-free shaft interior.",
    },
    evidenceStatus: "reconstructed",
    sourceNotes: [
      {
        uk: "Частка 70–75% — довідкова пропорція серії S; точні параметри конкретної S219 не публікувалися.",
        en: "70–75% split is series-level reference info; exact S219 tier geometry is unverified.",
      },
    ],
  },
  {
    id: "DRY-01-COOL",
    name: {
      uk: "Нижня секція охолодження",
      en: "Lower Cooling Section",
    },
    category: "dryer",
    parentId: "DRY-01",
    description: {
      uk: "Нижня частина шахти (орієнтир серії S: ~25–30% висоти), що продувається атмосферним повітрям.",
      en: "Lower shaft section (~25–30% of height at S-series level) ventilated with ambient air.",
    },
    function: {
      uk: "Знижує температуру зерна перед подачею в силоси (орієнтир серії: до +10 °C вище довкілля).",
      en: "Cools grain prior to silo storage (series guideline: to ~10 °C above ambient).",
    },
    evidenceStatus: "reconstructed",
    sourceNotes: [
      {
        uk: "Принцип охолодження підтверджений описом серії S на perry.in.ua.",
        en: "Cooling principle confirmed by perry.in.ua S-series overview.",
      },
    ],
  },
  {
    id: "DRY-02",
    name: {
      uk: "Внутрішня шахта та конічні короби",
      en: "Internal Grain Column & Air Ducts",
    },
    category: "dryer",
    parentId: "DRY-01",
    description: {
      uk: "Концептуальний розріз внутрішньої будови: потік зерна вниз між рядами перевернутих конічних коробів подачі та відведення повітря.",
      en: "Conceptual internal cutaway: descending grain column between staggered inverted conical supply/exhaust ducts.",
    },
    function: {
      uk: "Пояснює змішаний потік (Mixed Flow), коли кожне зерно рівномірно обдувається без застійних зон.",
      en: "Illustrates mixed-flow air contact through the descending grain bed without stagnant zones.",
    },
    evidenceStatus: "conceptual",
    sourceNotes: [
      {
        uk: "Загальний принцип конічних коробів підтверджений Perry S-серією; точна кількість і крок коробів S219 не розкриті.",
        en: "Conical duct principle verified for S-series; exact S219 duct count and spacing are unverified.",
      },
    ],
  },
  {
    id: "DIS-01",
    name: {
      uk: "Зона та механізм вивантаження",
      en: "Grain Discharge Area",
    },
    category: "dryer",
    parentId: "DRY-01",
    description: {
      uk: "Нижній бункер із дозованим механізмом випуску просушеного зерна на транспортер.",
      en: "Lower hopper with metered discharge onto the take-away conveyor.",
    },
    function: {
      uk: "Забезпечує рівномірне опускання всього шару зерна в шахті без перекосів.",
      en: "Ensures uniform downward speed across the entire shaft cross-section.",
    },
    evidenceStatus: "reconstructed",
    sourceNotes: [
      {
        uk: "Принцип контрольованого вивантаження підтверджений; точні деталі механізму S219 уточнюються.",
        en: "Controlled discharge principle verified; exact S219 mechanical detail pending verification.",
      },
    ],
  },
  {
    id: "STR-01",
    name: {
      uk: "Опорна рама, майданчики та сходи",
      en: "Support Frame, Catwalks & Ladder",
    },
    category: "structure",
    parentId: "DRY-01",
    description: {
      uk: "Силовий металокаркас, фундаментні опори, сервісні майданчики й безпечна драбина.",
      en: "Structural steel frame, concrete footings, service catwalks, and access ladder.",
    },
    function: {
      uk: "Несе вагу сушарки, піднімає зону вивантаження над конвеєром і дає доступ для обслуговування.",
      en: "Supports the loaded column, elevates discharge, and provides safe operator access.",
    },
    evidenceStatus: "reconstructed",
    sourceNotes: [
      {
        uk: "Конструктив каркаса залежить від конкретного проєкту фундаменту.",
        en: "Steelwork and foundations vary per site engineering.",
      },
    ],
  },
  {
    id: "AIR-01",
    name: {
      uk: "Повітряні камери (пленуми)",
      en: "Air Distribution Plenums",
    },
    category: "air",
    parentId: "DRY-01",
    description: {
      uk: "Бічні камери розподілу нагрітого агента сушіння, холодного повітря та відведення вологого повітря.",
      en: "Side chambers distributing heated drying air, ambient cooling air, and collecting exhaust.",
    },
    function: {
      uk: "Розділяє потоки теплого й холодного повітря по зонах шахти.",
      en: "Separates warm drying and ambient cooling air streams across shaft zones.",
    },
    evidenceStatus: "conceptual",
    sourceNotes: [
      {
        uk: "Концептуальне представлення для пояснення напрямків повітря без вигаданих параметрів тиску.",
        en: "Conceptual representation explaining air paths without fabricated pressure figures.",
      },
    ],
  },
  {
    id: "AIR-02",
    name: {
      uk: "Осьові вентилятори, CentriKleen та теплогенератор",
      en: "Axial Fans, CentriKleen & Burner System",
    },
    category: "air",
    parentId: "DRY-01",
    description: {
      uk: "Високоефективні осьові вентилятори з інверторним керуванням (VFD), опціями пилоочищення Perry CentriKleen (до 95% видимого пилу) та рециркуляції тепла, у парі з газовим/дизельним пальником або теплообмінником під біомасу.",
      en: "High-efficiency VFD-controlled axial fans with optional Perry CentriKleen dust collectors (up to 95% visible dust) and hot-air recirculation, paired with modulating gas/diesel burners or biomass heat exchangers.",
    },
    function: {
      uk: "Протягує сушильний агент і холодне повітря під розрідженням та адаптує потік під легкі культури (ріпак).",
      en: "Draws heated drying and ambient cooling air under negative pressure, adapting fan speed for light crops.",
    },
    specs: [
      {
        label: { uk: "Пилоочищення", en: "Dust Control" },
        value: { uk: "CentriKleen (до 95%) + LGCRS", en: "CentriKleen (up to 95%) + LGCRS" },
      },
      {
        label: { uk: "Види палива", en: "Fuel Options" },
        value: { uk: "Газ, LPG, дизель, біомаса", en: "Gas, LPG, Diesel, Biomass" },
      },
    ],
    evidenceStatus: "verified",
    sourceNotes: [
      {
        uk: "Опції вентиляторів, пальників, рециркуляції та CentriKleen підтверджені стор. 7–9, 13, 15 брошури Perry Savannah Series.",
        en: "Fan, burner, recirculation, and CentriKleen specifications verified in Perry Savannah Series brochure pp. 7–9, 13, 15.",
      },
    ],
  },
  {
    id: "TRN-01",
    name: {
      uk: "Норії та скребкова конвеєрна галерея Perry",
      en: "Perry Bucket Elevators & Chain Conveyor Gallery",
    },
    category: "transport",
    isContext: true,
    description: {
      uk: "Ковшові норії зі стрічками EP nitrile, решітчастими барабанами й вибухорозрядними панелями ATEX, а також скребкові й вигнуті транспортери (FC/FE) без контакту метал-по-металу (референс лінії Шостак: 60 т/год; лінійка Perry: до 1 000 т/год).",
      en: "Belt & bucket elevators with EP nitrile belting, slatted pulleys & ATEX explosion panels, paired with chain & flight and curved FC/FE conveyors with zero metal-to-metal contact (Shostak ref: 60 t/h; Perry range: up to 1,000 t/h).",
    },
    function: {
      uk: "Безперервно з'єднує завальну яму, аспіратор AC-60, вуличну сушарку, силоси та бункер авторозвантаження на рівній бетонній плиті.",
      en: "Links intake pit, AC-60 pre-cleaner, outdoor dryer, storage silos, and truck load-out on a flat concrete pad.",
    },
    specs: [
      {
        label: { uk: "Референс / Діапазон", en: "Ref / Full Range" },
        value: { uk: "60 т/год (лінійка 8–1 000 т/год)", en: "60 t/h (range 8–1,000 t/h)" },
      },
      {
        label: { uk: "Захист і ресурс", en: "Safety & Wear" },
        value: { uk: "Панелі ATEX + датчики швидкості", en: "ATEX panels + speed sensors" },
      },
    ],
    evidenceStatus: "verified",
    sourceNotes: [
      {
        uk: "Підтверджено кейсом Шостак (60 т/год) та Perry Customer Case Studies (стор. 6, 9, 19, 28 — серії Agricultural 60 tph, Heavy Duty 120 tph, Industrial до 600–1000 tph).",
        en: "Verified via Shostak case (60 t/h) and Perry Customer Case Studies (pp. 6, 9, 19, 28 — Agricultural, Heavy Duty, and Industrial ranges).",
      },
    ],
  },
  {
    id: "STO-01",
    name: {
      uk: "Буферні конусні та основні вентильовані силоси",
      en: "Hopper Buffer Bins & Ventilated Storage Silos",
    },
    category: "storage",
    isContext: true,
    description: {
      uk: "Оперативні конусні буферні хопери вологого/сухого зерна та оцинковані плоскодонні вентильовані силоси тривалого зберігання зі шнековими вивантажувачами (передній силос — з оглядовим розрізом).",
      en: "Conical hopper buffer bins for wet/dry surge holding and corrugated flat-bottom ventilated storage silos with silo discharge augers (front silo cutaway for visibility).",
    },
    function: {
      uk: "Накопичує та безпечно зберігає просушене й охолоджене зерно до моменту відвантаження.",
      en: "Safely holds and ventilates dried, cooled grain prior to dispatch.",
    },
    specs: [
      {
        label: { uk: "Ємність силосів Perry", en: "Perry Silo Range" },
        value: { uk: "До 11 000 т (пшениця 750 кг/м³)", en: "Up to 11,000 t (wheat 750 kg/m³)" },
      },
      {
        label: { uk: "Типи ємностей", en: "Bin Types" },
        value: { uk: "Конусні хопери + плоскодонні", en: "Hopper-bottom & Flat-bottom" },
      },
    ],
    evidenceStatus: "verified",
    sourceNotes: [
      {
        uk: "Лінійка силосів до 11 000 т та шнеків Silo Discharge Augers підтверджена брошурою Perry (стор. 23) та Case Studies (стор. 8).",
        en: "Silo range up to 11,000 t and Silo Discharge Augers verified in Perry brochure (p. 23) and Case Studies (p. 8).",
      },
    ],
  },
  {
    id: "OUT-01",
    name: {
      uk: "Естакада та бункер відвантаження в автотранспорт",
      en: "Elevated Truck Load-Out Hopper",
    },
    category: "loadout",
    isContext: true,
    description: {
      uk: "Піднятий оцинкований бункер швидкого відвантаження для контрольованого завантаження сухого зерна у зерновози.",
      en: "Elevated galvanized out-loading hopper for fast, controlled dispatch of dried grain into haul trucks.",
    },
    function: {
      uk: "Завершальна ланка технологічного циклу — оперативне відвантаження товарного зерна.",
      en: "Final stage of the plant cycle — fast dispatch of finished commercial grain.",
    },
    specs: [
      {
        label: { uk: "Тип вузла", en: "Unit Type" },
        value: { uk: "Модульний бункер проїзного типу", en: "Drive-through modular hopper" },
      },
    ],
    evidenceStatus: "reconstructed",
    sourceNotes: [
      {
        uk: "Модульні квадратні бункери Perry (Galvanised Modular Square Bins & Out-loading Conveyors) згадані в брошурі Perry (стор. 23) та Case Studies (стор. 24).",
        en: "Perry Galvanised Modular Square Bins & Out-loading Conveyors referenced in Perry brochure (p. 23) and Case Studies (p. 24).",
      },
    ],
  },
  {
    id: "CTRL-01",
    name: {
      uk: 'Шафа керування: 12" ПЛК Perry & The Grain Sentry (NIR)',
      en: '12" Perry PLC Plant Control Panel & Grain Sentry (NIR)',
    },
    category: "control",
    isContext: true,
    description: {
      uk: "Фірмова 12-дюймова сенсорна панель ПЛК із мнемосхемою всього заводу (керує сушаркою та до 10–20 машин лінії), автоналаштуванням під культуру, 70+ сповіщеннями зрозумілою мовою, віддаленим доступом із телефона/ПК та ІЧ-вологоміром The Grain Sentry.",
      en: "In-house 12-inch touchscreen PLC Plant Control Panel with full-plant mimic (controls dryer + up to 10–20 machines), automatic crop setup, 70+ plain-language alerts, remote iOS/Android/PC control, and Near-Infrared Grain Sentry.",
    },
    function: {
      uk: "Автоматично підтримує цільову вологість зерна на виході, регулюючи швидкість шиберів і температуру сушіння, та веде журнал для експорту в Excel.",
      en: "Automatically maintains target exit moisture by regulating discharge speed and drying temperature, with full Excel data logging.",
    },
    specs: [
      {
        label: { uk: "Екран і маршрути", en: "Screen & Routing" },
        value: { uk: '12" Touch Screen · до 20 машин', en: '12" Touch Screen · up to 20 units' },
      },
      {
        label: { uk: "Контроль вологості", en: "Moisture Control" },
        value: { uk: "Grain Sentry (Near Infrared)", en: "Grain Sentry (Near Infrared)" },
      },
    ],
    evidenceStatus: "verified",
    sourceNotes: [
      {
        uk: "Підтверджено стор. 10–13 оновленої брошури Perry (PLC Plant Control Panel, Phone App, The Grain Sentry NIR) та Case Studies (стор. 9, 11).",
        en: "Verified via updated Perry brochure pp. 10–13 (PLC Plant Control Panel, Phone App, The Grain Sentry NIR) and Case Studies (pp. 9, 11).",
      },
    ],
  },
];

export const EQUIPMENT_BY_ID: Record<string, EquipmentItem> = Object.fromEntries(
  EQUIPMENT_ITEMS.map((item) => [item.id, item])
);

export const PRIMARY_INSPECTABLE_IDS = [
  "IN-01",
  "ASP-01",
  "DRY-01",
  "DRY-02",
  "AIR-02",
  "TRN-01",
  "STO-01",
  "OUT-01",
  "CTRL-01",
] as const;
