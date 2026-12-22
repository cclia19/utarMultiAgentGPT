/**
 * Chat page wording in the three languages of the language switch.
 * Answers themselves come from Gemini in the chosen language (lib/followUps.ts).
 */

export type Lang = "en" | "ms" | "zh";
export const LANGS: { id: Lang; label: string }[] = [
    { id: "en", label: "EN" },
    { id: "ms", label: "BM" },
    { id: "zh", label: "中文" },
];

/** Browser language -> default UI language. */
export function defaultLang(): Lang {
    if (typeof navigator === "undefined") return "en";
    const l = (navigator.language || "").toLowerCase();
    if (l.startsWith("zh")) return "zh";
    if (l.startsWith("ms") || l.startsWith("id")) return "ms";
    return "en";
}

type Starter = { emoji: string; text: string };

export type Strings = {
    tagline: string;
    greetingTitle: string;
    greetingBody: string;
    startersTitle: string;
    /** A highlighted starter shown above the others (a current event). */
    featured?: Starter & { badge: string };
    starters: Starter[];
    placeholder: string;
    send: string;
    footer: string;
    answeredBy: string;
    followUpsTitle: string;
    waitingFor: string;
    sources: Record<string, string>;
    stages: Record<string, string>;
    helpful: string;
    report: string;
    /** Chat page controls: new chat, copy, try again, jump to latest, edit, sources. */
    /** "My campus" switch in the chat header; answers follow it when the question names no campus. */
    campus: { label: string; both: string; kampar: string; sungaiLong: string; sungaiLongShort: string };
    ui: {
        newChat: string;
        newChatStarted: string;
        undo: string;
        copy: string;
        copied: string;
        copyFailed: string;
        tryAgain: string;
        jumpToLatest: string;
        newAnswer: string;
        edit: string;
        editing: string;
        networkError: string;
    };
    disclaimer: {
        title: string;
        beta: string;
        intro: string;
        items: { title: string; body: string }[];
        acknowledge: string;
        cta: string;
    };
    /** First-visit welcome screen (the launch bento). */
    splash: {
        getStarted: string;
        answersAsCards: string;
        smartRouting: string;
        toRightOffice: string;
        routeQuestion: string;
        offices: { library: string; scholarships: string; admissions: string };
        darkMode: string;
        verified: string;
        liveBus: string;
        nextBus: string;
        notice: string;
        tapToRead: string;
        followUps: string;
        followUpChips: string[];
        departments: string;
        programmes: string;
        devices: string;
        atYourService: string;
        neverSleeps: string;
        askAnything: string;
        noHistory: string;
        close: string;
    };
};

export const STRINGS: Record<Lang, Strings> = {
    en: {
        tagline: "Ask me anything about UTAR",
        greetingTitle: "Hi 👋, I’m UTARCHAT",
        greetingBody: "Your UTAR buddy for courses, fees, exams, buses, offices and student life.",
        startersTitle: "Try asking",
        featured: { emoji: "🏃", text: "Tell me more about UTAR STRIDE25", badge: "New" },
        starters: [
            { emoji: "📅", text: "When does the {trimester} trimester start?" },
            { emoji: "🚌", text: "Bus to Westlake Homes" },
            { emoji: "📝", text: "How do I apply for a supplementary exam?" },
            { emoji: "💰", text: "How much is the Computer Science fee?" },
            { emoji: "🎓", text: "What scholarships can I apply for?" },
            { emoji: "🧠", text: "Where can I get counselling?" },
            { emoji: "📚", text: "What are the library opening hours?" },
            { emoji: "🏠", text: "How do I apply for hostel accommodation?" },
            { emoji: "🗓️", text: "When is the final exam timetable released?" },
            { emoji: "🔄", text: "How do I change my programme?" },
            { emoji: "💳", text: "How do I pay my fees online?" },
            { emoji: "💼", text: "How do I apply for industrial training?" },
            { emoji: "🌏", text: "Can I go on a student exchange?" },
            { emoji: "🩺", text: "Where is the campus clinic?" },
        ],
        placeholder: "Ask anything about UTAR…",
        send: "Send",
        footer: "UTARCHAT (beta) can make mistakes. Check important info with the UTAR office.",
        answeredBy: "Answered by",
        followUpsTitle: "Ask next",
        waitingFor: "Waiting for your reply about:",
        sources: { fileSearch: "UTAR knowledge base", pinned: "UTAR knowledge base", webFallback: "Official UTAR web", staffDirectory: "Staff directory", officialSchedule: "Official schedule" },
        stages: {
            analyzing: "Understanding your question",
            followUp: "Following up with {office}",
            followUpGeneral: "Following up",
            routing: "Finding the right office",
            agent_selected: "Asking {office}",
            officialPage: "Reading the page you shared",
            searching: "Checking {office} documents",
            staffDirectory: "Checking the staff directory",
            webFallback: "Checking UTAR websites",
            generalWeb: "Searching the web",
            reasoning: "Answering",
        },
        campus: { label: "My campus", both: "Both campuses", kampar: "Kampar", sungaiLong: "Sungai Long", sungaiLongShort: "Sg Long" },
        ui: {
            newChat: "New chat",
            newChatStarted: "New chat started",
            undo: "Undo",
            copy: "Copy answer",
            copied: "Copied",
            copyFailed: "Couldn't copy. Select the text instead.",
            tryAgain: "Try again",
            jumpToLatest: "Jump to latest",
            newAnswer: "New answer",
            edit: "Edit question",
            editing: "Editing your question",
            networkError: "Couldn't reach UTARCHAT. Check your connection and try again.",
        },
        helpful: "Helpful",
        report: "Report a problem",
        disclaimer: {
            title: "Welcome to UTARCHAT",
            beta: "Beta",
            intro: "A quick note before you start.",
            items: [
                { title: "AI guidance, not official decisions", body: "Answers come from official UTAR sources but can be wrong or incomplete. UTAR policies and announcements always prevail." },
                { title: "Keep personal data out", body: "Don’t type passwords, IC/passport numbers or bank details. Questions are logged anonymously to improve UTARCHAT, and a short-lived hash of your IP address is used only to stop abuse." },
                { title: "Verify what matters", body: "For admissions, exams, fees, scholarships, appeals or graduation, confirm with the UTAR office." },
            ],
            acknowledge: "I understand answers may contain mistakes and I’ll verify important information.",
            cta: "Start chatting",
        },
        splash: {
            getStarted: "Get started",
            answersAsCards: "Answers as cards",
            smartRouting: "Smart routing",
            toRightOffice: "to the right office",
            routeQuestion: "Any scholarships?",
            offices: { library: "Library", scholarships: "Scholarships", admissions: "Admissions" },
            darkMode: "Dark mode",
            verified: "UTAR verified",
            liveBus: "Live bus times",
            nextBus: "Next bus",
            notice: "Before you start",
            tapToRead: "Tap to read",
            followUps: "Suggested follow-ups",
            followUpChips: ["What about fees?", "Who do I contact?", "How do I apply?"],
            departments: "41 departments",
            programmes: "Programme structures",
            devices: "Phone & desktop",
            atYourService: "At your service",
            neverSleeps: "UTARCHAT never sleeps",
            askAnything: "Ask anything.",
            noHistory: "No history.",
            close: "Close",
        },
    },
    ms: {
        tagline: "Tanya saja, saya free service untuk anda 😉",
        greetingTitle: "Hai 👋, saya UTARCHAT",
        greetingBody: "Kawan UTAR anda untuk soal kursus, yuran, peperiksaan, bas, jabatan dan kehidupan kampus.",
        startersTitle: "Cuba tanya",
        featured: { emoji: "🏃", text: "Ceritakan tentang UTAR STRIDE25", badge: "Baharu" },
        starters: [
            { emoji: "📅", text: "Bila trimester {trimester} bermula?" },
            { emoji: "🚌", text: "Bas ke Westlake Homes" },
            { emoji: "📝", text: "Bagaimana memohon peperiksaan tambahan?" },
            { emoji: "💰", text: "Berapa yuran Sains Komputer?" },
            { emoji: "🎓", text: "Biasiswa apa yang boleh saya mohon?" },
            { emoji: "🧠", text: "Di mana boleh dapatkan kaunseling?" },
            { emoji: "📚", text: "Pukul berapa perpustakaan dibuka?" },
            { emoji: "🏠", text: "Bagaimana memohon asrama?" },
            { emoji: "🗓️", text: "Bila jadual peperiksaan akhir dikeluarkan?" },
            { emoji: "🔄", text: "Bagaimana menukar program?" },
            { emoji: "💳", text: "Bagaimana membayar yuran secara dalam talian?" },
            { emoji: "💼", text: "Bagaimana memohon latihan industri?" },
            { emoji: "🌏", text: "Boleh saya sertai pertukaran pelajar?" },
            { emoji: "🩺", text: "Di mana klinik kampus?" },
        ],
        placeholder: "Tanya apa sahaja tentang UTAR…",
        send: "Hantar",
        footer: "UTARCHAT (beta) boleh tersilap. Sahkan maklumat penting dengan pejabat UTAR.",
        answeredBy: "Dijawab oleh",
        followUpsTitle: "Tanya seterusnya",
        waitingFor: "Menunggu jawapan anda tentang:",
        sources: { fileSearch: "Pangkalan pengetahuan UTAR", pinned: "Pangkalan pengetahuan UTAR", webFallback: "Laman rasmi UTAR", staffDirectory: "Direktori staf", officialSchedule: "Jadual rasmi" },
        stages: {
            analyzing: "Memahami soalan anda",
            followUp: "Menyambung dengan {office}",
            followUpGeneral: "Menyambung perbualan",
            routing: "Mencari pejabat yang betul",
            agent_selected: "Bertanya {office}",
            officialPage: "Membaca laman yang anda kongsi",
            searching: "Menyemak dokumen {office}",
            staffDirectory: "Menyemak direktori staf",
            webFallback: "Menyemak laman web UTAR",
            generalWeb: "Mencari di web",
            reasoning: "Menjawab",
        },
        campus: { label: "Kampus saya", both: "Kedua-dua kampus", kampar: "Kampar", sungaiLong: "Sungai Long", sungaiLongShort: "Sg Long" },
        ui: {
            newChat: "Perbualan baharu",
            newChatStarted: "Perbualan baharu dimulakan",
            undo: "Buat asal",
            copy: "Salin jawapan",
            copied: "Disalin",
            copyFailed: "Tidak dapat menyalin. Sila pilih teks itu.",
            tryAgain: "Cuba lagi",
            jumpToLatest: "Ke mesej terkini",
            newAnswer: "Jawapan baharu",
            edit: "Sunting soalan",
            editing: "Menyunting soalan anda",
            networkError: "Tidak dapat menghubungi UTARCHAT. Semak sambungan anda dan cuba lagi.",
        },
        helpful: "Membantu",
        report: "Laporkan masalah",
        disclaimer: {
            title: "Selamat datang ke UTARCHAT",
            beta: "Beta",
            intro: "Nota ringkas sebelum anda mula.",
            items: [
                { title: "Panduan AI, bukan keputusan rasmi", body: "Jawapan berdasarkan sumber rasmi UTAR tetapi mungkin salah atau tidak lengkap. Dasar dan pengumuman UTAR sentiasa diutamakan." },
                { title: "Jangan kongsi data peribadi", body: "Jangan taip kata laluan, nombor IC/pasport atau butiran bank. Soalan direkodkan tanpa nama untuk menambah baik UTARCHAT, dan cincangan alamat IP anda disimpan sebentar hanya untuk menghalang penyalahgunaan." },
                { title: "Sahkan perkara penting", body: "Untuk kemasukan, peperiksaan, yuran, biasiswa, rayuan atau konvokesyen, sahkan dengan pejabat UTAR." },
            ],
            acknowledge: "Saya faham jawapan mungkin tersilap dan saya akan mengesahkan maklumat penting.",
            cta: "Mula berbual",
        },
        splash: {
            getStarted: "Mula",
            answersAsCards: "Jawapan dalam kad",
            smartRouting: "Penghalaan pintar",
            toRightOffice: "ke pejabat yang betul",
            routeQuestion: "Ada biasiswa?",
            offices: { library: "Perpustakaan", scholarships: "Biasiswa", admissions: "Kemasukan" },
            darkMode: "Mod gelap",
            verified: "Disahkan UTAR",
            liveBus: "Waktu bas",
            nextBus: "Bas seterusnya",
            notice: "Sebelum mula",
            tapToRead: "Ketik untuk baca",
            followUps: "Soalan susulan",
            followUpChips: ["Bagaimana dengan yuran?", "Siapa perlu dihubungi?", "Bagaimana memohon?"],
            departments: "41 jabatan",
            programmes: "Struktur program",
            devices: "Telefon & desktop",
            atYourService: "Sedia membantu",
            neverSleeps: "UTARCHAT tak pernah tidur",
            askAnything: "Tanya apa saja.",
            noHistory: "Tiada sejarah.",
            close: "Tutup",
        },
    },
    zh: {
        tagline: "你敢问，我敢答 😎",
        greetingTitle: "你好 👋，我是 UTARCHAT",
        greetingBody: "你的 UTAR 小帮手，课程、学费、考试、校车、部门、校园生活都可以问我。",
        startersTitle: "试试问",
        featured: { emoji: "🏃", text: "介绍一下 UTAR STRIDE25", badge: "新" },
        starters: [
            { emoji: "📅", text: "{trimester}学期什么时候开始？" },
            { emoji: "🚌", text: "去 Westlake Homes 的校车" },
            { emoji: "📝", text: "怎样申请补考？" },
            { emoji: "💰", text: "计算机科学的学费是多少？" },
            { emoji: "🎓", text: "我可以申请哪些奖学金？" },
            { emoji: "🧠", text: "哪里可以找辅导咨询？" },
            { emoji: "📚", text: "图书馆几点开？" },
            { emoji: "🏠", text: "怎么申请宿舍？" },
            { emoji: "🗓️", text: "期末考试时间表什么时候公布？" },
            { emoji: "🔄", text: "怎么转换课程？" },
            { emoji: "💳", text: "怎么在线缴付学费？" },
            { emoji: "💼", text: "怎么申请工业实习？" },
            { emoji: "🌏", text: "我可以参加交换生计划吗？" },
            { emoji: "🩺", text: "校园诊所在哪里？" },
        ],
        placeholder: "问任何关于 UTAR 的问题…",
        send: "发送",
        footer: "UTARCHAT（测试版）可能出错，重要信息请向 UTAR 部门确认。",
        answeredBy: "回答来自",
        followUpsTitle: "接着问",
        waitingFor: "等待你补充：",
        sources: { fileSearch: "UTAR 知识库", pinned: "UTAR 知识库", webFallback: "UTAR 官方网站", staffDirectory: "职员名录", officialSchedule: "官方时间表" },
        stages: {
            analyzing: "理解你的问题",
            followUp: "继续询问 {office}",
            followUpGeneral: "继续对话",
            routing: "寻找对的部门",
            agent_selected: "询问 {office}",
            officialPage: "阅读你分享的网页",
            searching: "查阅 {office} 文件",
            staffDirectory: "查询职员名录",
            webFallback: "查看 UTAR 网站",
            generalWeb: "正在搜索网络",
            reasoning: "正在回答",
        },
        campus: { label: "我的校区", both: "两个校区", kampar: "金宝", sungaiLong: "双溪龙", sungaiLongShort: "双溪龙" },
        ui: {
            newChat: "新对话",
            newChatStarted: "已开始新对话",
            undo: "撤销",
            copy: "复制答案",
            copied: "已复制",
            copyFailed: "无法复制，请手动选择文字。",
            tryAgain: "重试",
            jumpToLatest: "跳到最新",
            newAnswer: "新回答",
            edit: "编辑问题",
            editing: "正在编辑你的问题",
            networkError: "无法连接 UTARCHAT。请检查网络后重试。",
        },
        helpful: "有帮助",
        report: "报告问题",
        disclaimer: {
            title: "欢迎使用 UTARCHAT",
            beta: "测试版",
            intro: "开始前的小提醒。",
            items: [
                { title: "AI 指引，不是官方决定", body: "答案来自 UTAR 官方资料，但可能有误或不完整。一切以 UTAR 政策和公告为准。" },
                { title: "不要输入个人资料", body: "请勿输入密码、身份证/护照号码或银行资料。提问会匿名记录，用于改进 UTARCHAT；你的 IP 地址仅以短期保存的哈希值用于防止滥用。" },
                { title: "重要事项请核实", body: "入学、考试、学费、奖学金、申诉或毕业等事项，请向 UTAR 相关部门确认。" },
            ],
            acknowledge: "我明白答案可能有误，重要信息我会自行核实。",
            cta: "开始聊天",
        },
        splash: {
            getStarted: "开始使用",
            answersAsCards: "卡片式回答",
            smartRouting: "智能分流",
            toRightOffice: "直达对的部门",
            routeQuestion: "有奖学金吗？",
            offices: { library: "图书馆", scholarships: "奖学金", admissions: "招生处" },
            darkMode: "深色模式",
            verified: "UTAR 认证",
            liveBus: "巴士时刻",
            nextBus: "下一班",
            notice: "开始之前",
            tapToRead: "点击阅读",
            followUps: "推荐追问",
            followUpChips: ["学费呢？", "该联系谁？", "怎么申请？"],
            departments: "41 个部门",
            programmes: "课程结构",
            devices: "手机与电脑",
            atYourService: "随时为你服务",
            neverSleeps: "UTARCHAT 从不打烊",
            askAnything: "尽管问。",
            noHistory: "不留记录。",
            close: "关闭",
        },
    },
};
