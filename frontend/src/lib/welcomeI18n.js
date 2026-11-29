/**
 * Welcome-banner strings. This app has no UI-locale framework — terminology
 * comes from niche packs via useNiche().t(key, fallback) — so the banner
 * follows that same pattern: a small dictionary + t(key, fallback) lookup,
 * in the empire's four shipped languages (EN / ES / FR / ZH-CN), chosen from
 * the browser language and defaulting to English.
 * NOTE: UI welcome copy only — no accounting terms, so nothing here falls
 * under the accounting-terminology human-review flag.
 */
const STRINGS = {
  en: {
    region: "New member welcomes",
    welcomeNamed: "Welcome to Bookkeeping, {name}!",
    newCustomer: "A new customer just joined Bookkeeping — welcome!",
    genericName: "a new customer",
    freeMember: "Free member",
    paidWelcome: "{name} just started their paid membership — welcome to the paid circle, referral ready now!",
    happyHere: "We're happy you're here!",
    everyoneWelcome: "Everyone welcome our newest member!",
    gladHere: "We're glad you're here!",
    pause: "Pause the welcome ticker",
    resume: "Resume the welcome ticker",
    parade: "Meet the rest of the Mind At Ease family",
    consentTitle: "One quick question first — how should we welcome you?",
    consentBody:
      "Our welcome banner near the top of the site celebrates every new member, free or paid. You choose what it says about you. Nothing is announced until you pick, and you can change this any time in Settings.",
    choiceNamed: "Show my display name",
    displayNamePlaceholder: "Display name (e.g. BuilderMike)",
    choiceAnonymous: "Welcome me anonymously — just say a new customer joined",
    choiceOptOut: "Don't announce me at all",
    consentSave: "Save my choice",
    consentSaved: "Welcome choice saved",
    consentError: "Could not save that — please try again",
  },
  es: {
    region: "Bienvenidas a nuevos miembros",
    welcomeNamed: "¡Te damos la bienvenida a Bookkeeping, {name}!",
    newCustomer: "¡Un nuevo cliente se acaba de unir a Bookkeeping! ¡Bienvenido!",
    genericName: "un nuevo cliente",
    freeMember: "Miembro gratuito",
    paidWelcome: "¡{name} acaba de comenzar su membresía paga — bienvenido al círculo pago, ya puedes referir!",
    happyHere: "¡Nos alegra que estés aquí!",
    everyoneWelcome: "¡Den la bienvenida a nuestro miembro más reciente!",
    gladHere: "¡Qué bueno que estás aquí!",
    pause: "Pausar el anuncio de bienvenidas",
    resume: "Reanudar el anuncio de bienvenidas",
    parade: "Conoce al resto de la familia Mind At Ease",
    consentTitle: "Una pregunta rápida primero: ¿cómo quieres que te demos la bienvenida?",
    consentBody:
      "Nuestro anuncio de bienvenida, cerca de la parte superior del sitio, celebra a cada nuevo miembro, gratis o de pago. Tú eliges lo que dice de ti. No se anuncia nada hasta que elijas, y puedes cambiarlo cuando quieras en Ajustes.",
    choiceNamed: "Mostrar mi nombre público",
    displayNamePlaceholder: "Nombre público (ej. ConstructorMike)",
    choiceAnonymous: "Darme la bienvenida de forma anónima: solo decir que se unió un nuevo cliente",
    choiceOptOut: "No anunciarme en absoluto",
    consentSave: "Guardar mi elección",
    consentSaved: "Elección de bienvenida guardada",
    consentError: "No se pudo guardar — inténtalo de nuevo",
  },
  fr: {
    region: "Bienvenues des nouveaux membres",
    welcomeNamed: "Bienvenue sur Bookkeeping, {name} !",
    newCustomer: "Un nouveau client vient de rejoindre Bookkeeping — bienvenue !",
    genericName: "un nouveau client",
    freeMember: "Membre gratuit",
    paidWelcome: "{name} vient de commencer son abonnement payant — bienvenue dans le cercle payant, le parrainage est prêt !",
    happyHere: "Nous sommes ravis que vous soyez là !",
    everyoneWelcome: "Souhaitez la bienvenue à notre nouveau membre !",
    gladHere: "Nous sommes heureux de vous accueillir !",
    pause: "Mettre le bandeau de bienvenue en pause",
    resume: "Reprendre le bandeau de bienvenue",
    parade: "Découvrez le reste de la famille Mind At Ease",
    consentTitle: "Une petite question d'abord — comment devons-nous vous accueillir ?",
    consentBody:
      "Notre bandeau de bienvenue, près du haut du site, célèbre chaque nouveau membre, gratuit ou payant. C'est vous qui choisissez ce qu'il dit de vous. Rien n'est annoncé avant votre choix, et vous pouvez le modifier à tout moment dans les Paramètres.",
    choiceNamed: "Afficher mon nom public",
    displayNamePlaceholder: "Nom public (ex. MikeLeBricoleur)",
    choiceAnonymous: "M'accueillir anonymement — dire simplement qu'un nouveau client nous a rejoints",
    choiceOptOut: "Ne pas m'annoncer du tout",
    consentSave: "Enregistrer mon choix",
    consentSaved: "Choix de bienvenue enregistré",
    consentError: "Enregistrement impossible — veuillez réessayer",
  },
  "zh-CN": {
    region: "新成员欢迎",
    welcomeNamed: "欢迎来到 Bookkeeping，{name}！",
    newCustomer: "一位新客户刚刚加入了 Bookkeeping——欢迎！",
    genericName: "一位新客户",
    freeMember: "免费会员",
    paidWelcome: "{name}刚刚开通了付费会员——欢迎加入付费圈子，现在就可以推荐了！",
    happyHere: "很高兴你来到这里！",
    everyoneWelcome: "大家一起来欢迎我们的新成员！",
    gladHere: "我们很高兴你在这里！",
    pause: "暂停欢迎滚动条",
    resume: "继续欢迎滚动条",
    parade: "认识 Mind At Ease 家族的其他成员",
    consentTitle: "先问一个小问题——我们该如何欢迎你？",
    consentBody:
      "我们网站顶部的欢迎横幅会庆祝每一位新成员，无论免费还是付费。由你决定它如何介绍你。在你做出选择之前，不会发布任何公告；你也可以随时在“设置”中更改。",
    choiceNamed: "显示我的公开名称",
    displayNamePlaceholder: "公开名称（例如：BuilderMike）",
    choiceAnonymous: "匿名欢迎我——只需说有一位新客户加入",
    choiceOptOut: "完全不要公告我",
    consentSave: "保存我的选择",
    consentSaved: "欢迎选择已保存",
    consentError: "无法保存——请重试",
  },
};

export function welcomeLocale() {
  const lang = (typeof navigator !== "undefined" && navigator.language) || "en";
  if (lang.toLowerCase().startsWith("zh")) return "zh-CN";
  const short = lang.slice(0, 2).toLowerCase();
  return STRINGS[short] ? short : "en";
}

/** t(key, vars) — same call shape as the niche-pack t(key, fallback). */
export function welcomeT(key, vars) {
  const dict = STRINGS[welcomeLocale()] || STRINGS.en;
  let s = dict[key] || STRINGS.en[key] || key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(v);
  }
  return s;
}
