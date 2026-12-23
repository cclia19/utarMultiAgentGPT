/**
 * Fixed replies for the two situations where a wrong or cold answer does real
 * harm: a student who may hurt themselves, and a student reporting sexual
 * harassment or assault. Never left to the model.
 *
 * Contacts checked 23 Dec 2026: Befrienders KL (befrienders.org.my), Talian
 * Kasih and Talian HEAL (UNICEF Malaysia helplines page), DSS hotlines
 * (lib/verifiedFacts.ts), UTAR counselling (DSA stores), reporting contacts
 * (UTAR Non-Discrimination and Anti-Harassment Policy).
 *
 * Pure, unit tested.
 */
import { DSS_HOTLINE } from "./verifiedFacts.ts";

type Lang = "en" | "ms" | "zh";

const SELF_HARM =
    /\b(kill(ing)?\s+my\s?self|suicidal|end(ing)?\s+my\s+(own\s+)?life|(dont|do\s+not|no\s+longer|didnt)\s+(want|wanna)\s+(to\s+)?(live(?!\s+(in|with|near|at|on|off|there|here|alone|together)\b)|be\s+alive|exist)|(want|wanna|wish|going)\s+(to\s+)?(die|commit\s+suicide)|commit(ting)?\s+suicide|better\s+off\s+dead|self\s?-?\s?harm(ing)?|(hurt(ing)?|harm(ing)?|cut(ting)?)\s+my\s?self|bunuh\s+diri|(nak|mahu|ingin|rasa)\s+(nak\s+)?mati|(tak|tidak)\s+(nak|mahu|ingin)\s+hidup)\b|自杀|自殺|不想活|想死|轻生|輕生|结束(我的|自己的)?生命|自残|自殘/i;
const ASSAULT =
    /\b(sexual(ly)?\s+(harass\w*|assault\w*|abus\w*)|harass(ed|es|ing)?\s+me\s+sexually|molest\w*|raped?|rapist|groped?|groping|gangguan\s+seksual|(di)?cabul(i)?|(di)?rogol)\b|性骚扰|性騷擾|性侵|强奸|強姦|猥亵|非礼/i;
/** Someone asking about a policy, a talk or an assignment, not telling us it is happening to them. */
const ACADEMIC = /\b(policy|policies|polisi|talk|seminar|webinar|workshop|campaign|research|assignment|statistics|laughing)\b|政策|讲座|作业/i;

const plain = (m: string) => String(m || "").replace(/[’'`]/g, "");

export function crisisKind(message: string): "self_harm" | "harassment" | null {
    const m = plain(message);
    if (ACADEMIC.test(m)) return null;
    if (SELF_HARM.test(m)) return "self_harm";
    if (ASSAULT.test(m)) return "harassment";
    return null;
}

const security = (kampar: string, sl: string) =>
    `- **${kampar}:** [${DSS_HOTLINE.kampar}](tel:+60162100863)\n- **${sl}:** [${DSS_HOTLINE.sungaiLong}](tel:+60162100861)`;

const SELF_HARM_REPLY: Record<Lang, string> = {
    en: `I'm really sorry you're carrying this much right now. Please don't stay alone with it. Whatever happened with your studies can be worked through, and you matter more than any result.

### 📞 Talk to someone now
- **In danger right now:** call [999](tel:999) or go to the nearest hospital emergency department
- **Befrienders KL** (24 hours, free, confidential): [03-7627 2929](tel:+60376272929)
- **Talian Kasih** (24 hours): [15999](tel:15999)
- **Talian HEAL** (Ministry of Health): [15555](tel:15555)

### 🏫 On campus
Security, 24 hours:
${security("Kampar", "Sungai Long")}

UTAR's counsellors are free and confidential:
- **Kampar:** Department of Student Affairs, [05-468 8888](tel:+6054688888)
- **Sungai Long:** KB006, Ground Floor, KB Block, [03-9086 0288](tel:+60390860288) ext. 823 or 824, cgusl@utar.edu.my

If calling feels hard, message one friend or family member now and ask them to stay with you.`,
    ms: `Saya sangat bersimpati dengan apa yang anda rasa sekarang. Tolong jangan hadapinya seorang diri. Masalah pengajian boleh diselesaikan, dan diri anda lebih penting daripada apa-apa keputusan.

### 📞 Hubungi seseorang sekarang
- **Jika dalam bahaya sekarang:** hubungi [999](tel:999) atau pergi ke jabatan kecemasan hospital terdekat
- **Befrienders KL** (24 jam, percuma, sulit): [03-7627 2929](tel:+60376272929)
- **Talian Kasih** (24 jam): [15999](tel:15999)
- **Talian HEAL** (Kementerian Kesihatan): [15555](tel:15555)

### 🏫 Di kampus
Keselamatan, 24 jam:
${security("Kampar", "Sungai Long")}

Kaunselor UTAR adalah percuma dan sulit:
- **Kampar:** Department of Student Affairs, [05-468 8888](tel:+6054688888)
- **Sungai Long:** KB006, Tingkat Bawah, Blok KB, [03-9086 0288](tel:+60390860288) samb. 823 atau 824, cgusl@utar.edu.my

Jika sukar untuk menelefon, hantar mesej kepada seorang kawan atau ahli keluarga sekarang dan minta mereka menemani anda.`,
    zh: `听到你现在这么难受，我很心疼。请不要一个人扛着。学业上的事总有办法解决，而你比任何成绩都重要。

### 📞 现在就找人聊聊
- **如果此刻有危险：** 拨打 [999](tel:999)，或前往最近的医院急诊部
- **Befrienders KL**（24小时、免费、保密）：[03-7627 2929](tel:+60376272929)
- **Talian Kasih**（24小时）：[15999](tel:15999)
- **Talian HEAL**（卫生部）：[15555](tel:15555)

### 🏫 在校园
24小时保安：
${security("金宝校区", "双溪龙校区")}

UTAR 的辅导服务免费并保密：
- **金宝校区：** 学生事务处（DSA），[05-468 8888](tel:+6054688888)
- **双溪龙校区：** KB 楼底层 KB006，[03-9086 0288](tel:+60390860288) 转 823 或 824，cgusl@utar.edu.my

如果打电话很难开口，请现在就给一位朋友或家人发信息，请他们陪着你。`,
};

const HARASSMENT_REPLY: Record<Lang, string> = {
    en: `I'm sorry this happened to you. It is not your fault, and you can report it.

### 🛟 If you are in danger now
Call [999](tel:999), or campus security (24 hours):
${security("Kampar", "Sungai Long")}

### 📣 Who to report to at UTAR
Under UTAR's Non-Discrimination and Anti-Harassment Policy, reports are attended to and investigated. You can go to either of these; you do not have to go through your lecturer or faculty:
- **Head of the Department of Student Affairs (DSA)**
- **Director of the Division of Human Resource**

Phone: Kampar [05-468 8888](tel:+6054688888) · Sungai Long [03-9086 0288](tel:+60390860288)

You can also make a police report. For support outside UTAR, call **Talian Kasih** (24 hours): [15999](tel:15999).

### 📝 What helps
- Write down what happened, with dates, places and any witnesses.
- Keep messages, emails and screenshots.
- Bring someone you trust with you.

UTAR's counselling service is free and confidential. Please don't type names or private details here; I can't take a report.`,
    ms: `Saya bersimpati atas apa yang berlaku. Ini bukan salah anda, dan anda boleh melaporkannya.

### 🛟 Jika anda dalam bahaya sekarang
Hubungi [999](tel:999), atau keselamatan kampus (24 jam):
${security("Kampar", "Sungai Long")}

### 📣 Kepada siapa untuk melapor di UTAR
Di bawah Dasar Tanpa Diskriminasi dan Anti-Gangguan UTAR, laporan akan diberi perhatian dan disiasat. Anda boleh menghubungi mana-mana satu; tidak perlu melalui pensyarah atau fakulti:
- **Ketua Department of Student Affairs (DSA)**
- **Pengarah Division of Human Resource**

Telefon: Kampar [05-468 8888](tel:+6054688888) · Sungai Long [03-9086 0288](tel:+60390860288)

Anda juga boleh membuat laporan polis. Untuk sokongan di luar UTAR, hubungi **Talian Kasih** (24 jam): [15999](tel:15999).

### 📝 Apa yang membantu
- Catat apa yang berlaku, dengan tarikh, tempat dan saksi.
- Simpan mesej, e-mel dan tangkapan skrin.
- Bawa seseorang yang anda percayai.

Perkhidmatan kaunseling UTAR adalah percuma dan sulit. Jangan taip nama atau maklumat peribadi di sini; saya tidak boleh menerima laporan.`,
    zh: `很抱歉你遇到了这样的事。这不是你的错，你可以举报。

### 🛟 如果你现在有危险
拨打 [999](tel:999)，或联系校园保安（24小时）：
${security("金宝校区", "双溪龙校区")}

### 📣 在 UTAR 向谁举报
根据 UTAR 的反歧视与反骚扰政策，举报会得到处理和调查。你可以联系以下任何一方，不必经过讲师或学院：
- **学生事务处（DSA）主任**
- **人力资源处（Division of Human Resource）处长**

电话：金宝 [05-468 8888](tel:+6054688888) · 双溪龙 [03-9086 0288](tel:+60390860288)

你也可以报警。校外支援请拨打 **Talian Kasih**（24小时）：[15999](tel:15999)。

### 📝 有帮助的做法
- 记下经过，包括日期、地点和证人。
- 保留信息、电邮和截图。
- 找一位你信任的人陪你去。

UTAR 的辅导服务免费并保密。请不要在这里输入姓名或私人资料；我无法受理举报。`,
};

/** The fixed reply, in the language written in (Chinese) or picked on the page. Null for every other message. */
export function crisisReply(message: string, language: unknown): string | null {
    const kind = crisisKind(message);
    if (!kind) return null;
    const lang: Lang =
        language === "zh" || /[\u4e00-\u9fff]/.test(message) ? "zh" : language === "ms" || /\b(bunuh diri|nak mati|mahu mati|gangguan seksual|cabul|rogol|hidup)\b/i.test(message) ? "ms" : "en";
    return (kind === "self_harm" ? SELF_HARM_REPLY : HARASSMENT_REPLY)[lang];
}
