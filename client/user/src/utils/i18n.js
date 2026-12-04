const dictionaries = {
 en: {nearby:"Near me", mapPins:"Map pins", reviews:"Reviews", book:"Book", available:"Available"},
 hi: {nearby:"मेरे पास", mapPins:"नक्शे पर स्थान", reviews:"समीक्षाएँ", book:"बुक करें", available:"उपलब्ध"},
 kn: {nearby:"ನನ್ನ ಹತ್ತಿರ", mapPins:"ನಕ್ಷೆ ಗುರುತುಗಳು", reviews:"ವಿಮರ್ಶೆಗಳು", book:"ಬುಕ್ ಮಾಡಿ", available:"ಲಭ್ಯ"}
};
export const getLanguage = () => localStorage.getItem("turfkaro-language") || "en";
export const setLanguage = (lang) => localStorage.setItem("turfkaro-language", lang);
export const t = (key, lang=getLanguage()) => dictionaries[lang]?.[key] || dictionaries.en[key] || key;
export const languageOptions = [{value:"en",label:"English"},{value:"hi",label:"हिन्दी"},{value:"kn",label:"ಕನ್ನಡ"}];
