/**
 * UTAR STRIDE25 (25th Anniversary run & walk challenge, Jan 2027): a
 * hand-made reply for "tell me about STRIDE25" so the promotion always reads
 * the same and costs nothing; detailed questions ("can I use a smartwatch?")
 * go to the knowledge base, which has the organisers' FAQ.
 *
 * Source: "UTAR STRIDE25 FAQs" (RGO-GMM, DSA & USSRC, 22 Oct 2026), questions
 * 1-33, and the official poster. Remove after the event (and set
 * FEATURED_SCENE in components/MascotScenes.tsx to null).
 *
 * Pure, unit tested.
 */

const NAME = /\b(utar\s*)?strides?\s*-?\s*25\b|stride25/i;
const OVERVIEW = /\b(tell\s+me(\s+more)?\s+about|more\s+(info|information|details)\s+(on|about)|what\s+is|what's|whats|info|information|details|explain|apa\s+itu|ceritakan|maklumat|tentang)\b|是什么|介绍|了解|是什麼|介紹/i;

/** Any question about STRIDE25 (answered from the FAQ in the General store). */
export const mentionsStride25 = (message: string) => NAME.test(String(message || ""));

export const STRIDE25_REGISTER_URL = "https://forms.gle/1foTPae7sVoUeGnp7";

/** "Tell me more about UTAR STRIDE25", "what is stride25?", "STRIDE25", "apa itu STRIDE25", "STRIDE25是什么". */
export function isStride25Overview(message: string): boolean {
    const q = String(message || "").trim();
    if (!NAME.test(q) || q.length > 80) return false;
    const rest = q.replace(NAME, "").replace(/[?!.。？！\s]+/g, " ").trim();
    return rest === "" || OVERVIEW.test(q);
}

export type Stride25Phase = "open" | "late" | "over";

/** Registration closes after 27 Dec 2026; the last event is on 30 Jan 2027 (Malaysia dates). */
export function stride25Phase(now: Date = new Date()): Stride25Phase {
    const day = new Date(now.getTime() + 8 * 3600_000).toISOString().slice(0, 10);
    return day <= "2026-12-27" ? "open" : day <= "2027-01-30" ? "late" : "over";
}

const REGISTER_LINE = /^- \*\*(Register:|Pendaftaran:|报名：)\*\*.*$/m;
const LATE_LINE: Record<string, string> = {
    en: "- **Registration:** closed on 27 Dec 2026 for the 25-day challenge. You can still join the walk/run on 30 Jan with the **Grand Finale Package** (no finisher medal); e-mail your campus contact below.",
    ms: "- **Pendaftaran:** cabaran 25 hari telah ditutup pada 27 Dis 2026. Anda masih boleh menyertai acara 30 Jan dengan **Grand Finale Package** (tanpa pingat penamat); e-mel kepada kampus anda di bawah.",
    zh: "- **报名：** 25天挑战已于2026年12月27日截止。你仍可通过 **Grand Finale Package** 参加1月30日的活动（不含完赛奖牌）；请电邮下方所属校区。",
};
const OVER_NOTE: Record<string, string> = {
    en: "> STRIDE25 ended on 30 January 2027. Thank you to everyone who took part! For medals, prizes or e-certificates, e-mail your campus contact below.\n\n",
    ms: "> STRIDE25 telah berakhir pada 30 Januari 2027. Terima kasih kepada semua peserta! Untuk pingat, hadiah atau e-sijil, e-mel kepada kampus anda di bawah.\n\n",
    zh: "> STRIDE25 已于2027年1月30日结束，感谢每一位参与者！奖牌、奖品或电子证书请电邮下方所属校区。\n\n",
};

const EN = `### 🏃 UTAR STRIDE25 Challenge
**Step Up for UTAR 25: 5,000 steps a day for 25 days!** 👟

A health and fitness challenge for UTAR's **25th Anniversary (2002–2027)**. Everyone in the UTAR community is welcome: students, staff, alumni, families and partners. Walking is enough; you don't need to be a runner. 🚶‍♀️🚶

### 📅 2-in-1 fun
| | When | What |
|---|---|---|
| 📱 **Virtual Step Challenge** | **5–29 Jan 2027** | 5,000 steps a day for 25 days (125,000 in total), tracked with the **StepUp** app |
| 🏁 **Grand Finale** | **30 Jan 2027** | 2.5 km Fun Walk/Run + Fiesta at **Kampar** and **Sungai Long** campuses |

### 🎟️ How to join
- **Register:** 1–27 Dec 2026 👉 [Register for STRIDE25](${STRIDE25_REGISTER_URL})
- **Fee:** RM25 per participant
- **Then:** install **StepUp** (App Store or Google Play). After your paid registration is confirmed, you'll get a WhatsApp and email invite to your STRIDE25 group. Do a short test walk and sync before 5 Jan. ✅

### 🏅 What you get
- 👕 UTAR 25th Anniversary limited-edition T-shirt (paid participants)
- 🥇 **Finisher medal:** 5,000 steps a day **and/or** 125,000 steps in 25 days, **plus** the 2.5 km on 30 Jan within the time limit
- 🏆 Prize for the highest total steps · 🎁 Happy Feet lucky draw
- 📜 E-certificate (details to be announced)

### 💡 Good to know
- 📲 Keep your phone with you: steps count only through the StepUp app (smartwatches and fitness trackers aren't supported).
- 🔄 Sync every day. Missed a day? Keep going: 125,000 steps in total still makes you a finisher.
- 👨‍👩‍👧 One registration and one StepUp account per person, family members included.

📧 **Questions?** Kampar: ussrc.kpr@utar.edu.my · Sungai Long: ussrc.sl@utar.edu.my

_Organised by RGO-GMM, DSA and USSRC. Prizes and medals follow the published eligibility rules._ 💪`;

const MS = `### 🏃 Cabaran UTAR STRIDE25
**Step Up for UTAR 25: 5,000 langkah sehari selama 25 hari!** 👟

Cabaran kesihatan dan kecergasan sempena **Ulang Tahun Ke-25 UTAR (2002–2027)**. Semua warga UTAR dialu-alukan: pelajar, staf, alumni, keluarga dan rakan kongsi. Berjalan pun sudah memadai; anda tidak perlu menjadi pelari. 🚶‍♀️🚶

### 📅 Dua acara dalam satu
| | Bila | Apa |
|---|---|---|
| 📱 **Cabaran Langkah Maya** | **5–29 Jan 2027** | 5,000 langkah sehari selama 25 hari (125,000 kesemuanya), direkod dengan aplikasi **StepUp** |
| 🏁 **Grand Finale** | **30 Jan 2027** | Fun Walk/Run 2.5 km + Fiesta di Kampus **Kampar** dan **Sungai Long** |

### 🎟️ Cara menyertai
- **Pendaftaran:** 1–27 Dis 2026 👉 [Daftar STRIDE25](${STRIDE25_REGISTER_URL})
- **Yuran:** RM25 seorang
- **Seterusnya:** pasang **StepUp** (App Store atau Google Play). Selepas pendaftaran berbayar disahkan, anda akan menerima jemputan melalui WhatsApp dan e-mel ke kumpulan STRIDE25. Buat ujian berjalan dan sync sebelum 5 Jan. ✅

### 🏅 Apa yang anda dapat
- 👕 Baju-T edisi terhad Ulang Tahun Ke-25 UTAR (peserta berbayar)
- 🥇 **Pingat penamat:** 5,000 langkah sehari **dan/atau** 125,000 langkah dalam 25 hari, **serta** menamatkan 2.5 km pada 30 Jan dalam masa yang ditetapkan
- 🏆 Hadiah untuk jumlah langkah tertinggi · 🎁 Cabutan bertuah Happy Feet
- 📜 E-sijil (butiran akan diumumkan)

### 💡 Perlu tahu
- 📲 Bawa telefon anda: langkah hanya dikira melalui aplikasi StepUp (jam pintar dan penjejak kecergasan tidak disokong).
- 🔄 Sync setiap hari. Terlepas satu hari? Teruskan: jumlah 125,000 langkah masih melayakkan anda sebagai penamat.
- 👨‍👩‍👧 Satu pendaftaran dan satu akaun StepUp bagi setiap orang, termasuk ahli keluarga.

📧 **Pertanyaan?** Kampar: ussrc.kpr@utar.edu.my · Sungai Long: ussrc.sl@utar.edu.my

_Anjuran RGO-GMM, DSA dan USSRC. Hadiah dan pingat tertakluk kepada syarat kelayakan yang diumumkan._ 💪`;

const ZH = `### 🏃 UTAR STRIDE25 挑战
**Step Up for UTAR 25：连续25天，每天5,000步！** 👟

为庆祝 **拉曼大学25周年（2002–2027）** 举办的健康与健身挑战。全体拉大人都欢迎参加：学生、职员、校友、家人和合作伙伴。走路就可以，不必会跑步。🚶‍♀️🚶

### 📅 二合一活动
| | 日期 | 内容 |
|---|---|---|
| 📱 **线上步数挑战** | **2027年1月5日–29日** | 25天每天5,000步（共125,000步），用 **StepUp** 应用记录 |
| 🏁 **压轴大会** | **2027年1月30日** | **金宝**和**双溪龙**校区 2.5公里 Fun Walk/Run + 嘉年华 |

### 🎟️ 如何参加
- **报名：** 2026年12月1日–27日 👉 [报名 STRIDE25](${STRIDE25_REGISTER_URL})
- **费用：** 每人 RM25
- **之后：** 安装 **StepUp**（App Store 或 Google Play）。付费报名确认后，你会通过 WhatsApp 和电邮收到加入 STRIDE25 群组的邀请。请在1月5日前先试走并同步。✅

### 🏅 你会获得
- 👕 拉大25周年限量版T恤（付费参加者）
- 🥇 **完赛奖牌：** 每天5,000步 **和/或** 25天共125,000步，**并且** 在1月30日于规定时间内完成2.5公里
- 🏆 总步数最高者奖品 · 🎁 Happy Feet 幸运抽奖
- 📜 电子证书（详情另行公布）

### 💡 小提醒
- 📲 随身携带手机：只计算 StepUp 应用记录的步数（不支持智能手表和健身手环）。
- 🔄 每天同步。漏了一天？继续走：25天共125,000步仍可成为完赛者。
- 👨‍👩‍👧 每人只能报名一次、使用一个 StepUp 账号，家人也一样。

📧 **有疑问？** 金宝：ussrc.kpr@utar.edu.my · 双溪龙：ussrc.sl@utar.edu.my

_主办单位：RGO-GMM、DSA 与 USSRC。奖品与奖牌以公布的资格条件为准。_ 💪`;

export function stride25Reply(language: unknown, now: Date = new Date()): string {
    const lang = language === "ms" || language === "zh" ? language : "en";
    const text = lang === "ms" ? MS : lang === "zh" ? ZH : EN;
    const phase = stride25Phase(now);
    if (phase === "open") return text;
    const late = text.replace(REGISTER_LINE, LATE_LINE[lang]);
    return phase === "late" ? late : OVER_NOTE[lang] + late;
}

export function stride25FollowUps(language: unknown, now: Date = new Date()): string[] {
    if (stride25Phase(now) !== "open") {
        if (language === "ms") return ["Boleh saya sertai STRIDE25 lewat?", "Bagaimana mendapat pingat penamat STRIDE25?"];
        if (language === "zh") return ["现在还能参加 STRIDE25 吗？", "怎样获得 STRIDE25 完赛奖牌？"];
        return ["Can I still join STRIDE25 late?", "How do I get the STRIDE25 finisher medal?"];
    }
    if (language === "ms") return ["Bagaimana mendaftar STRIDE25?", "Boleh keluarga saya sertai STRIDE25?", "Bagaimana mendapat pingat penamat STRIDE25?"];
    if (language === "zh") return ["怎么报名 STRIDE25？", "家人可以参加 STRIDE25 吗？", "怎样获得 STRIDE25 完赛奖牌？"];
    return ["How do I register for STRIDE25?", "Can my family join STRIDE25?", "Can I use a smartwatch for STRIDE25?"];
}
