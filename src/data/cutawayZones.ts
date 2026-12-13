import type { ZoneId } from "../cutaway/constants";
import type { EvidenceStatus, LocalizedText } from "./equipment";

export interface CutawayZoneSpec {
  label: LocalizedText;
  value: LocalizedText;
}

export interface CutawayZoneInfo {
  id: ZoneId;
  code: LocalizedText;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  function: LocalizedText;
  specs: CutawayZoneSpec[];
  evidenceStatus: EvidenceStatus;
  sourceNote: LocalizedText;
}

export const CUTAWAY_ZONES_INFO: Record<ZoneId, CutawayZoneInfo> = {
  overview: {
    id: "overview",
    code: { uk: "SAVANNAH · СЕРІЯ S", en: "SAVANNAH · S-SERIES" },
    title: {
      uk: "Шахтна сушарка Perry серії Savannah (розріз)",
      en: "Perry Savannah S-Series Shaft Dryer (Cutaway)",
    },
    subtitle: {
      uk: "Безперервний змішаний потік (Continuous Mixed Flow) для вуличної експлуатації",
      en: "Outdoor Continuous Mixed-Flow Grain Drying Architecture",
    },
    description: {
      uk: "Цей 3D-розріз показує внутрішню інженерну схему вуличної сушарки Perry серії Savannah, встановленої на комплексі. Зовнішні оцинковані вітрозахисні панелі відкриті, щоб було видно рух зерна вниз під власною вагою між рядами конусних повітряних коробів, поділ на зону гарячого сушіння (~70–75%) і холодного охолодження (~25–30%) та нижній конвеєр вивантаження.",
      en: "This 3D cutaway reveals the internal engineering schematic of the outdoor Perry Savannah S-Series dryer on the complex. Weatherproof galvanized panels open to expose gravity grain flow around staggered tapered air ducts, the ~70–75% drying / ~25–30% cooling split, and the bottom discharge conveyor.",
    },
    function: {
      uk: "Дбайливе потокове сушіння зернових, кукурудзи, ріпаку, соняшнику та сої на відкритому бетонному майданчику відповідно до британських стандартів BS6399 і BS5950.",
      en: "Gentle continuous drying of cereals, maize, oilseed rape, sunflower, and soya on a flat outdoor concrete pad, engineered to BS6399 and BS5950.",
    },
    specs: [
      {
        label: { uk: "Діапазон серії", en: "Series Capacity" },
        value: { uk: "5 – 150 т/год", en: "5 – 150 t/h" },
      },
      {
        label: { uk: "Сталь шахти і коробів", en: "Column & Duct Steel" },
        value: { uk: "1,6 мм оцинк. (BS5950)", en: "1.6 mm Galv. (BS5950)" },
      },
      {
        label: { uk: "Поділ шахти", en: "Column Split" },
        value: { uk: "70–75% суш. / 25–30% охол.", en: "70–75% Dry / 25–30% Cool" },
      },
      {
        label: { uk: "Автоматика", en: "Automation" },
        value: { uk: '12" ПЛК + Grain Sentry NIR', en: '12" PLC + Grain Sentry NIR' },
      },
    ],
    evidenceStatus: "verified",
    sourceNote: {
      uk: "Підтверджено офіційними брошурами Perry Continuous Mixed Flow Grain Driers (стор. 3, 12, 17–20) та perryofoakley.co.uk. Геометрія розрізу адаптована для наочної демонстрації потоків.",
      en: "Verified via official Perry Continuous Mixed Flow Grain Driers brochures (pp. 3, 12, 17–20) and perryofoakley.co.uk. Cutaway proportions adapted for clear flow visualization.",
    },
  },
  buffer: {
    id: "buffer",
    code: { uk: "ЗОНА 01 · БУФЕР", en: "ZONE 01 · BUFFER" },
    title: {
      uk: "Верхня резервна (буферна) секція",
      en: "Top Roof & Reserve Buffer Section",
    },
    subtitle: {
      uk: "Постійне заповнення шахти без підсосу повітря",
      en: "Permanent Column Head & Air Seal",
    },
    description: {
      uk: "Вологе зерно після попереднього очищення в аспіраторі AC-60 піднімається норією та рівномірно заповнює верхній резервний бункер. Завдяки системі подачі за запитом (Feed-on-Demand) або конвеєру з поверненням надлишку шахта завжди залишається повною.",
      en: "Pre-cleaned wet grain from the AC-60 aspirator is lifted by the bucket elevator into the overhead reserve hopper. Feed-on-demand or flow-and-return conveying keeps the grain column permanently full.",
    },
    function: {
      uk: "Гарантує рівномірний тиск зернового стовпа й герметизує верх сушарки, щоб гаряче повітря проходило виключно крізь шар зерна, а не виходило вгору.",
      en: "Maintains uniform downward grain flow and seals the top of the column so heated air passes strictly through the grain bed.",
    },
    specs: [
      {
        label: { uk: "Подача зерна", en: "Feed Mode" },
        value: { uk: "За запитом / Flow & Return", en: "Feed-on-Demand / Flow & Return" },
      },
      {
        label: { uk: "Сервісний доступ", en: "Roof Access" },
        value: { uk: "Огорожа + 2 люки (від 4 м)", en: "Guardrail + 2 Roof Hatches" },
      },
      {
        label: { uk: "Резервна надбудова", en: "Extra Reserve" },
        value: { uk: "+550 мм (>50 т/год за запитом)", en: "+550 mm (>50 t/h on-demand)" },
      },
      {
        label: { uk: "Контроль рівня", en: "Level Sensing" },
        value: { uk: "Ємнісні датчики ПЛК", en: "PLC Proximity Probes" },
      },
    ],
    evidenceStatus: "verified",
    sourceNote: {
      uk: "Підтверджено схемою Principle of Operation (стор. 7, 17, 18 офіційної брошури Perry Savannah Series).",
      en: "Verified by Principle of Operation diagram and specs (pp. 7, 17, 18 of Perry Savannah Series brochure).",
    },
  },
  drying: {
    id: "drying",
    code: { uk: "ЗОНА 02 · СУШІННЯ", en: "ZONE 02 · DRYING" },
    title: {
      uk: "Шахтна зона сушіння (~70–75% висоти)",
      en: "Mixed-Flow Drying Column (~70–75% Height)",
    },
    subtitle: {
      uk: "Конусні повітряні короби без внутрішніх поличок",
      en: "Ledge-Free Tapered Conical Air Ducts",
    },
    description: {
      uk: "Шахова система перевернутих конусних (звужених) коробів з оцинкованої сталі 1,6 мм розподіляє нагріте повітря рівномірно по всій ширині шахти. Зерно плавно обтікає короби у прямотоці, протитечії та перехресному потоці без локального перегріву.",
      en: "Staggered rows of 1.6 mm galvanized tapered air ducts distribute heated air evenly across the entire bed width. Grain weaves gently around the ducts in mixed co-current and counter-current contact.",
    },
    function: {
      uk: "Повністю безполичкова внутрішня конструкція (Ledge-Free Design) запобігає налипанню пилу й полови — це критично знижує пожежний ризик під час сушіння соняшнику, ріпаку та кукурудзи.",
      en: "Completely ledge-free internal column eliminates dust and chaff traps, reducing fire risk when drying oilseeds and maize.",
    },
    specs: [
      {
        label: { uk: "Конструкція шахти", en: "Column Interior" },
        value: { uk: "Без поличок (Ledge-Free)", en: "Completely Ledge-Free" },
      },
      {
        label: { uk: "Форма коробів", en: "Air Duct Profile" },
        value: { uk: "Конусні (Tapered, 1,6 мм)", en: "Tapered Conical (1.6 mm)" },
      },
      {
        label: { uk: "Референс температур", en: "Reference Temp" },
        value: { uk: "110–125 °C (за культурою)", en: "110–125 °C (crop-preset)" },
      },
      {
        label: { uk: "Пожежний захист", en: "Fire Safety" },
        value: { uk: "Лінійний термокабель (опція)", en: "Linear Heat Cable (opt.)" },
      },
    ],
    evidenceStatus: "verified",
    sourceNote: {
      uk: "Підтверджено брошурами Perry (стор. 3, 13, 17, 18, 20) та кейсом S610 Lions Den (стор. 3 Case Studies).",
      en: "Verified via Perry brochures (pp. 3, 13, 17, 18, 20) and Lions Den S610 case study (Case Studies p. 3).",
    },
  },
  cooling: {
    id: "cooling",
    code: { uk: "ЗОНА 03 · ОХОЛОДЖЕННЯ", en: "ZONE 03 · COOLING" },
    title: {
      uk: "Регульована зона охолодження (~25–30%)",
      en: "Variable Ambient Cooling Section (~25–30%)",
    },
    subtitle: {
      uk: "Стабілізація температури зерна перед закладанням у силоси",
      en: "Pre-Storage Grain Temperature Stabilization",
    },
    description: {
      uk: "Нижні 25–30% шахти відокремлені перегородкою й продуваються чистим атмосферним повітрям через бічні жалюзі та шибери (Cooling Air Slides). Оператор може змінювати висоту зони охолодження важелями прямо з рівня землі.",
      en: "The bottom 25–30% of the column draws fresh ambient air through dedicated cooling slides and doors. Ground-level control levers let operators vary the cooling section from minimum to maximum.",
    },
    function: {
      uk: "Знімає залишкове тепло з просушеного зерна перед транспортуванням у силоси тривалого зберігання, запобігаючи конденсату й псуванню збіжжя. Можлива рециркуляція цього підігрітого повітря назад до пальника.",
      en: "Cools dried grain before silo storage to prevent condensation and spoilage, with optional hot-air recirculation returning unsaturated warm air to the burner plenum.",
    },
    specs: [
      {
        label: { uk: "Частка шахти", en: "Cooling Share" },
        value: { uk: "25% – 30% висоти", en: "25% – 30% of column" },
      },
      {
        label: { uk: "Регулювання", en: "Adjustment" },
        value: { uk: "Важелі з рівня землі", en: "Ground-level levers" },
      },
      {
        label: { uk: "Рециркуляція тепла", en: "Heat Recirculation" },
        value: { uk: "Економія палива до 16–24%", en: "16–24% fuel saving (opt.)" },
      },
      {
        label: { uk: "Подача повітря", en: "Air Intake" },
        value: { uk: "Атмосферне через шибери", en: "Ambient Cooling Slides" },
      },
    ],
    evidenceStatus: "verified",
    sourceNote: {
      uk: "Підтверджено брошурою Perry (стор. 3, 13 Energy Saving Hot Air Recirculation, стор. 17 Principle of Operation).",
      en: "Verified via Perry brochure (p. 3, p. 13 Energy Saving Hot Air Recirculation, p. 17 Principle of Operation).",
    },
  },
  discharge: {
    id: "discharge",
    code: { uk: "ЗОНА 04 · ВИВАНТАЖЕННЯ", en: "ZONE 04 · DISCHARGE" },
    title: {
      uk: "Пневматичний шиберний випуск і нижній конвеєр",
      en: "Pneumatic Shutter Discharge & Chain Conveyor",
    },
    subtitle: {
      uk: "Рівномірне опускання всього зернового шару без перекосів",
      en: "Full-Bed Metered Discharge onto Flat Concrete Pad",
    },
    description: {
      uk: "Усі сушарки серії Savannah оснащуються оцинкованим пневматичним шиберним розвантажувачем (Pneumatic Shutter Discharge) із втулками з фосфористої бронзи на всіх шарнірах, оглядовими вікнами та ручними заслінками (для менших моделей та серії Mistral доступний вальцевий випуск). Знизу зерно приймає скребковий транспортер.",
      en: "Savannah Series dryers feature a heavy-duty galvanized pneumatically controlled shutter discharge with phosphor-bronze bushes on all pivot points, hopper sight glasses, and hand slides (roller discharge standard on Mistral), feeding a chain-and-flight conveyor.",
    },
    function: {
      uk: "Імпульсне відкриття шиберів за командою ПЛК забезпечує однакову швидкість руху зерна по всьому перерізу шахти — навіть на дуже вологому зерні та насіннєвих партіях. Скребкові транспортери Perry працюють без контакту метал-по-металу й дозволяють монтаж на рівній бетонній плиті.",
      en: "PLC-timed shutter pulses ensure consistent movement across the full bed even on high-moisture or seed crops, while Perry chain-and-flight conveyors allow installation on a simple flat concrete pad.",
    },
    specs: [
      {
        label: { uk: "Механізм Savannah", en: "Savannah Mechanism" },
        value: { uk: "Пневмошибери (бронз. втулки)", en: "Pneumatic Shutters (Bronze)" },
      },
      {
        label: { uk: "Керування швидкістю", en: "Speed Control" },
        value: { uk: "Авто ПЛК / Grain Sentry", en: "Auto PLC / Grain Sentry" },
      },
      {
        label: { uk: "Нижній транспортер", en: "Bottom Conveyor" },
        value: { uk: "Скребковий (без метал-метал)", en: "Chain & Flight (non-metal)" },
      },
      {
        label: { uk: "Фундамент", en: "Foundation" },
        value: { uk: "Рівна бетонна плита", en: "Flat Concrete Pad" },
      },
    ],
    evidenceStatus: "verified",
    sourceNote: {
      uk: "Підтверджено стор. 3, 4, 5 (Drier Discharge), 17 брошури Perry та стор. 19, 28 Case Studies.",
      en: "Verified via Perry brochure pp. 3, 4, 5 (Drier Discharge), 17 and Case Studies pp. 19, 28.",
    },
  },
  heat: {
    id: "heat",
    code: { uk: "ЗОНА 05 · ТЕПЛОГЕНЕРАТОР", en: "ZONE 05 · BURNER" },
    title: {
      uk: "Пальниковий блок і припливний пленум",
      en: "Burner System & Heated Air Plenum",
    },
    subtitle: {
      uk: "Прямий нагрів або теплообмінник під різні види палива",
      en: "Direct or Indirect Heat Exchanger Fuel Flexibility",
    },
    description: {
      uk: "Теплогенератор подає підготовлене гаряче повітря у верхній припливний пленум. Perry комплектує сушарки модульованими газовими пальниками (природний газ / LPG), 3-ступеневими дизельними/гасовими пальниками або повітряними теплообмінниками під біомасу, тріску, пелети, пару чи вугілля.",
      en: "The furnace assembly supplies heated air into the upper intake plenum. Perry offers modulating natural gas/LPG burners, 3-stage diesel/kerosene burners, or air-to-air heat exchangers for biomass, steam, or coal.",
    },
    function: {
      uk: "За вибором культури на 12-дюймовому екрані ПЛК автоматично встановлює оптимальну температуру сушильного агента (безпечну навіть для пивоварного ячменю, насіння та продовольчої пшениці).",
      en: "Selecting the crop on the 12-inch PLC touchscreen automatically configures safe target air temperatures for feed grain, malting barley, oilseeds, or seed crops.",
    },
    specs: [
      {
        label: { uk: "Види палива", en: "Fuel Choices" },
        value: { uk: "Газ, LPG, дизель, біомаса", en: "Gas, LPG, Diesel, Biomass" },
      },
      {
        label: { uk: "Режими нагріву", en: "Firing Modes" },
        value: { uk: "Прямий або з теплообмінником", en: "Direct or Heat Exchanger" },
      },
      {
        label: { uk: "Модуляція", en: "Burner Control" },
        value: { uk: "Плавна (газ) / 3-ступ. (дизель)", en: "Modulating / 3-Stage PLC" },
      },
      {
        label: { uk: "Контроль вологості", en: "Moisture Loop" },
        value: { uk: "За датчиками T° або ІЧ NIR", en: "Temp sensors or NIR Sentry" },
      },
    ],
    evidenceStatus: "verified",
    sourceNote: {
      uk: "Підтверджено стор. 8 (Drier Burner & Fuel Options), стор. 10–12 брошури Perry Savannah Series.",
      en: "Verified via Perry Savannah Series brochure p. 8 (Drier Burner & Fuel Options) and pp. 10–12.",
    },
  },
  fans: {
    id: "fans",
    code: { uk: "ЗОНА 06 · ВЕНТИЛЯТОРИ", en: "ZONE 06 · AXIAL FANS" },
    title: {
      uk: "Осьові вентилятори та пилоочищення CentriKleen",
      en: "High-Efficiency Axial Fans & CentriKleen Dust Control",
    },
    subtitle: {
      uk: "Робота під розрідженням з інверторним керуванням",
      en: "Induced-Draft Airflow with VFD Inverter Control",
    },
    description: {
      uk: "Високоефективні осьові вентилятори (фронтального або вертикального компонування) витягують вологе повітря з верхньої зони сушіння та відпрацьоване повітря із зони охолодження. Частотні перетворювачі (інвертори) дозволяють автоматично знижувати потік повітря на дрібнонасінних культурах (ріпак), щоб зерно не виносило з шахти.",
      en: "High-efficiency axial flow fans (front- or vertically mounted) draw moisture-laden air through the column under negative pressure. VFD inverter control automatically reduces airflow for light seeds like oilseed rape.",
    },
    function: {
      uk: "Вентилятори можуть оснащуватися пневможалюзі від пилу й опадів, глушниками шуму, системою повернення полови LGCRS та циклонними насадками Perry CentriKleen (збирають до 95% видимого пилу без додаткових двигунів).",
      en: "Fans can be fitted with pneumatic dust/weather shutters, silencers, Light Grain & Chaff Recovery (LGCRS), and Perry CentriKleen cyclonic collectors capturing up to 95% of visible dust without extra motors.",
    },
    specs: [
      {
        label: { uk: "Регулювання потоку", en: "Airflow Control" },
        value: { uk: "Інвертори (VFD) / шибери", en: "VFD Inverters / Air Bleeds" },
      },
      {
        label: { uk: "Пилоочищення (опція)", en: "Dust Collection" },
        value: { uk: "CentriKleen — до 95% пилу", en: "CentriKleen — up to 95% dust" },
      },
      {
        label: { uk: "Очищення пленуму", en: "Plenum Recovery" },
        value: { uk: "Пневмоклапан LGCRS (опція)", en: "Pneumatic LGCRS (optional)" },
      },
      {
        label: { uk: "Типорозміри CentriKleen", en: "Fan Sizes" },
        value: { uk: "Для вентиляторів Ø1,0 і Ø1,25 м", en: "Suits Ø1.0 m & Ø1.25 m fans" },
      },
    ],
    evidenceStatus: "verified",
    sourceNote: {
      uk: "Підтверджено стор. 7 (Highly Efficient Axial Flow Fans), стор. 9 (LGCRS) та стор. 15 (CentriKleen, верифіковано Harper Adams University).",
      en: "Verified via Perry brochure p. 7 (Axial Flow Fans), p. 9 (LGCRS), and p. 15 (CentriKleen, verified by Harper Adams University).",
    },
  },
};
