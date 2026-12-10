// ===== LocalKit i18n: English source -> French, language switch, DOM translation =====
// English is the source language; every French string lives in FR (chrome, framework),
// TOOLN/TOOLD (tool names and descriptions, see i18n-tools.js) or STR (tool panels, i18n-strings.js).
window.I18N=(()=>{
const CAT={Images:'Images',PDF:'PDF',Data:'Données',Developer:'Développeur',Text:'Texte',Design:'Design',Files:'Fichiers',Utilities:'Utilitaires',Business:'Business',Social:'Réseaux sociaux',Security:'Sécurité',Media:'Médias',All:'Tout'};

const FR={
// ---- page shell
'LocalKit - free file tools, 100% in your browser':'LocalKit - outils de fichiers gratuits, 100% dans votre navigateur',
'Free file tools that run in your browser. Nothing is uploaded.':'Des outils de fichiers gratuits qui tournent dans votre navigateur. Rien n\'est envoyé.',
'Loading tools...':'Chargement des outils...',
'Loading LocalKit':'Chargement de LocalKit',
'LocalKit home':'Accueil LocalKit',
'Nothing leaves your device*':'Rien ne quitte votre appareil*',
'Theme':'Thème',
'Toggle light and dark theme':'Basculer entre thème clair et sombre',
'Switch language':'Changer de langue',
'Every file tool,':'Tous les outils de fichiers,',
'right in your browser.':'directement dans votre navigateur.',
'Images, PDFs, video, audio, data, code and more. Drop a file and we show what you can do with it.':'Images, PDF, vidéo, audio, données, code et plus. Déposez un fichier, on vous montre tout ce qu\'on peut en faire.',
'Drop anything here':'Déposez n\'importe quoi ici',
'or click to choose files. We figure out what it is.':'ou cliquez pour choisir des fichiers. On détecte le type tout seul.',
'Drop files here or press Enter to choose files':'Déposez des fichiers ici ou appuyez sur Entrée pour en choisir',
'Take a photo':'Prendre une photo',
'Search tools (e.g. compress, QR, merge, json)':'Rechercher un outil (ex. compresser, QR, fusionner, json)',
'Search tools':'Rechercher un outil',
'Suggested for your file':'Suggérés pour votre fichier',
'All tools':'Tous les outils',
'Open tools':'Outils ouverts',
'Close':'Fermer',
'Close all':'Tout fermer',
'Close tab':'Fermer l\'onglet',
'Close tab (Esc)':'Fermer l\'onglet (Échap)',
'More tools for this file':'Plus d\'outils pour ce fichier',
'Local tools never upload your files. Tools marked ':'Les outils locaux n\'envoient jamais vos fichiers. Les outils marqués ',
' ask for consent and say where data goes. Anonymous usage stats stay in your browser and can be turned off. ':' demandent votre accord et indiquent où vont les données. Les statistiques anonymes restent dans votre navigateur et peuvent être désactivées. ',
'What each file type supports':'Ce que chaque type de fichier permet',
// ---- directory
'Jump back in:':'Reprendre :',
'Add to favorites':'Ajouter aux favoris',
'Remove from favorites':'Retirer des favoris',
'No favorites yet. Star the tools you use most (the star on any tool card) and they will wait for you here.':'Aucun favori pour l\'instant. Ajoutez une étoile aux outils que vous utilisez le plus (l\'étoile sur chaque fiche) et ils vous attendront ici.',
'Nothing here yet. Tools you open will show up in this list.':'Rien pour l\'instant. Les outils que vous ouvrez apparaîtront dans cette liste.',
'Favorites':'Favoris',
'Recent':'Récents',
'Runs in your browser. Your file never leaves your device.':'Tourne dans votre navigateur. Votre fichier ne quitte jamais votre appareil.',
'Runs in your browser. Nothing is uploaded.':'Tourne dans votre navigateur. Rien n\'est envoyé.',
'uses an online service':'utilise un service en ligne',
// ---- framework helpers
'Run':'Lancer',
'Calculate':'Calculer',
'Copy':'Copier',
'Retry':'Réessayer',
'Working...':'Traitement...',
'Choose a file first':'Choisissez d\'abord un fichier',
'No file chosen':'Aucun fichier choisi',
'(no file needed)':'(aucun fichier nécessaire)',
'Paste or type here':'Collez ou saisissez ici',
'Text A':'Texte A',
'Text B':'Texte B',
'to':'en',
'No pages selected':'Aucune page sélectionnée',
'Cannot read image':'Impossible de lire l\'image',
'No readable text found':'Aucun texte lisible trouvé',
'Download':'Télécharger',
'result.txt':'resultat.txt',
// ---- file panel (app.js)
'Split PDF':'Diviser un PDF',
'Groups of pages, comma separated':'Groupes de pages, séparés par des virgules',
'Split into files (ZIP)':'Diviser en plusieurs fichiers (ZIP)',
'Every page separate':'Chaque page séparément',
'Extract or delete pages':'Extraire ou supprimer des pages',
'Extract / delete':'Extraire / supprimer',
'Keep these pages':'Garder ces pages',
'Delete these pages':'Supprimer ces pages',
'Show info':'Afficher les infos',
'PDF info':'Infos du PDF',
'Merge PDFs':'Fusionner des PDF',
'Images to PDF':'Images en PDF',
'Convert & compress image':'Convertir et compresser une image',
'Quality':'Qualité',
'Resize image':'Redimensionner l\'image',
'Resize (keep ratio)':'Redimensionner (garder le ratio)',
'Width px':'Largeur px',
'Image filter':'Filtre d\'image',
'Apply':'Appliquer',
'grayscale':'niveaux de gris',
'invert':'inverser',
'sepia':'sépia',
'blur':'flou',
'Web (1280px, q80)':'Web (1280 px, q80)',
'WhatsApp (1600px, q70)':'WhatsApp (1600 px, q70)',
'Instagram square (1080)':'Instagram carré (1080)',
'LinkedIn post (1080x1350)':'Publication LinkedIn (1080x1350)',
'Passport 413x531':'Photo d\'identité 413x531',
'Thumbnail (200px, WebP)':'Miniature (200 px, WebP)',
'Tiny file (800px, q50)':'Fichier minuscule (800 px, q50)',
'Photo presets: compress & resize':'Profils photo : compresser et redimensionner',
'Profile':'Profil',
'Merge photos into one image':'Fusionner des photos en une image',
'Merge into one image':'Fusionner en une image',
'Vertical':'Vertical',
'Horizontal':'Horizontal',
'Grid (2 columns)':'Grille (2 colonnes)',
'Video: grab a frame':'Vidéo : capturer une image',
'At second':'À la seconde',
'Save frame as PNG':'Enregistrer l\'image en PNG',
'Document text (docx/xlsx/pptx)':'Texte du document (docx/xlsx/pptx)',
'Extract text':'Extraire le texte',
'Text to PDF':'Texte en PDF',
'Convert to PDF':'Convertir en PDF',
'Hex view (unknown file type)':'Vue hexadécimale (type inconnu)',
'Show first 256 bytes':'Afficher les 256 premiers octets',
'Rename / change extension':'Renommer / changer l\'extension',
'Save copy':'Enregistrer une copie',
'Archive contents':'Contenu de l\'archive',
'List contents':'Lister le contenu',
'Extract all (re-zip)':'Tout extraire (re-zip)',
'Zip files together':'Compresser les fichiers ensemble',
'JSON':'JSON',
'Prettify':'Formater',
'Minify':'Minifier',
'CSV':'CSV',
'Convert to JSON':'Convertir en JSON',
'Text stats':'Statistiques du texte',
'Count':'Compter',
'Characters':'Caractères',
'Words':'Mots',
'Lines':'Lignes',
'File checksum':'Empreinte du fichier',
'Compute':'Calculer',
'Base64 encode':'Encodage Base64',
'To Base64':'En Base64',
'QR code generator (text, link, WiFi...)':'Générateur de QR code (texte, lien, WiFi...)',
'Size':'Taille',
'Color':'Couleur',
'Generate':'Générer',
'Password generator':'Générateur de mot de passe',
'Length':'Longueur',
'Symbols':'Symboles',
'Text & code tools':'Outils texte et code',
'Hash text':'Hacher un texte',
'Color converter':'Convertisseur de couleur',
'Timestamp to date':'Horodatage en date',
'Camera':'Caméra',
'Take photo':'Prendre la photo',
'Base64 decode':'Décoder Base64',
'URL encode':'Encoder l\'URL',
'URL decode':'Décoder l\'URL',
'JSON prettify':'Formater le JSON',
'UPPERCASE':'MAJUSCULES',
'lowercase':'minuscules',
'Slugify':'Slugifier',
'Count words':'Compter les mots',
// ---- media / OCR (app2.js)
'Cannot load':'Chargement impossible',
'Loading media engine (31 MB, first time only)...':'Chargement du moteur média (31 Mo, uniquement la première fois)...',
'WebM (VP8)':'WebM (VP8)',
'Start (s)':'Début (s)',
'Length (s)':'Durée (s)',
'Light (CRF 30)':'Léger (CRF 30)',
'Strong (CRF 35)':'Fort (CRF 35)',
'Max (CRF 40)':'Maximal (CRF 40)',
'Keep size':'Garder la taille',
'Compress video':'Compresser la vidéo',
'Extract MP3':'Extraire en MP3',
'Extract audio':'Extraire l\'audio',
'Read text':'Lire le texte',
'OCR: image to text':'OCR : image en texte',
'Loading OCR engine...':'Chargement du moteur OCR...',
'Convert HEIC':'Convertir du HEIC',
'HEIC (iPhone photo) to JPG/PNG':'HEIC (photo iPhone) en JPG/PNG',
'Scan QR code':'Lire un QR code',
'Read a QR code from this image':'Lire un QR code dans cette image',
'Text / link':'Texte / lien',
'Text or URL':'Texte ou URL',
'Network name':'Nom du réseau',
'vCard (contact)':'vCard (contact)',
'Full name':'Nom complet',
'Phone call':'Appel téléphonique',
'WhatsApp chat':'Discussion WhatsApp',
'Number with country code, no +':'Numéro avec indicatif, sans +',
'QR code':'QR code',
'Warning: could not verify this QR (try a larger size or lower contrast risk).':'Attention : impossible de vérifier ce QR (essayez une image plus grande ou moins contrastée).',
// ---- analytics
'Something went wrong':'Un problème est survenu',
'LocalKit counts anonymous usage stats (tool names and broad types only - never files, names or contents). They stay in this browser.':'LocalKit compte des statistiques anonymes (noms d\'outils et grandes catégories uniquement, jamais les fichiers, noms ou contenus). Elles restent dans ce navigateur.',
'under 1s':'moins d\'1 s',
'over 30s':'plus de 30 s',
// ---- consent / online tools
'I understand what is sent and I agree':'Je comprends ce qui est envoyé et j\'accepte',
'I agree':'J\'accepte',
'This tool needs an internet connection':'Cet outil a besoin d\'une connexion internet',
'Works outside the browser:':'Fonctionne hors du navigateur :',
// ---- common labels used across panels
'File':'Fichier',
'Files':'Fichiers',
'Name':'Nom',
'Format':'Format',
'Output':'Résultat',
'Result':'Résultat',
'Options':'Options',
'Advanced':'Avancé',
'Preview':'Aperçu',
'Download result':'Télécharger le résultat',
'Add':'Ajouter',
'Remove':'Retirer',
'Delete':'Supprimer',
'Clear':'Effacer',
'Reset':'Réinitialiser',
'Save':'Enregistrer',
'Cancel':'Annuler',
'OK':'OK',
'Yes':'Oui',
'No':'Non',
'Open':'Ouvrir',
'Edit':'Modifier',
'Search':'Rechercher',
'Select':'Sélectionner',
'Choose file':'Choisir un fichier',
'Choose a file':'Choisir un fichier',
'Drag and drop or click':'Glissez-déposez ou cliquez',
'Pages':'Pages',
'Page':'Page',
'Width':'Largeur',
'Height':'Hauteur',
'Rotate':'Pivoter',
'Rotate all pages':'Pivoter toutes les pages',
'Merge':'Fusionner',
'Split':'Diviser',
'Compress':'Compresser',
'Convert':'Convertir',
'Watermark':'Filigrane',
'Encrypt':'Chiffrer',
'Decrypt':'Déchiffrer',
'Password':'Mot de passe',
'Text':'Texte',
'Image':'Image',
'Images':'Images',
'Video':'Vidéo',
'Audio':'Audio',
'Language':'Langue',
'French':'Français',
'English':'Anglais',
'Error':'Erreur'
};

// dynamic strings: [regexp, replacement function]
const PAT=[
[/^No tools match "(.*)"\. Try another word, or browse the categories above\.$/,(m)=>`Aucun outil ne correspond à « ${m[1]} ». Essayez un autre mot ou parcourez les catégories ci-dessus.`],
[/^(\d+) of (\d+) tools$/,(m)=>`${m[1]} sur ${m[2]} outils`],
[/^All (\d+)$/,(m)=>`Tout ${m[1]}`],
[/^(\d+) tools$/,(m)=>`${m[1]} outils`],
[/^uses an online service: (.*)$/,(m)=>`utilise un service en ligne : ${t(m[1])}`],
[/^Uses an online service \((.*)\)\. This tool works outside the browser: what you enter is sent to that service, and only after you tick a consent box\.$/,(m)=>`Utilise un service en ligne (${m[1]}). Cet outil fonctionne hors du navigateur : ce que vous saisissez est envoyé à ce service, et seulement après avoir coché la case d'accord.`],
[/^(.*) · also in (.*)$/,(m)=>`${t(m[1])} · aussi dans ${m[2].split(', ').map(x=>CAT[x]||x).join(', ')}`],
[/^Download (.+)$/,(m)=>`Télécharger ${m[1]}`],
[/^Error: (.*)$/,(m)=>`Erreur : ${t(m[1])}`],
[/^Create PDF from (\d+) images?\)?$/,(m)=>`Créer un PDF à partir de ${m[1]} image(s)`],
[/^Create PDF from (\d+) image\(s\)$/,(m)=>`Créer un PDF à partir de ${m[1]} image(s)`],
[/^Apply to (\d+) images?\)?$/,(m)=>`Appliquer à ${m[1]} image(s)`],
[/^Apply to (\d+) image\(s\)$/,(m)=>`Appliquer à ${m[1]} image(s)`],
[/^Zip all (\d+) files$/,(m)=>`Compresser les ${m[1]} fichiers`],
[/^Merge (\d+) PDFs$/,(m)=>`Fusionner ${m[1]} PDF`],
[/^(Images|PDF|Data|Developer|Text|Design|Files|Utilities|Business|Social|Security|Media) (\d+)$/,(m)=>`${CAT[m[1]]||m[1]} ${m[2]}`],
[/^(Images|PDF|Data|Developer|Text|Design|Files|Utilities|Business|Social|Security|Media): (.+)$/,(m)=>`${CAT[m[1]]||m[1]} : ${t(m[2])}`],
[/^★ Favorites (\d+)$/,(m)=>`★ Favoris ${m[1]}`],
[/^Recent (\d+)$/,(m)=>`Récents ${m[1]}`],
[/^(\d+)% smaller$/,(m)=>`${m[1]} % plus petit`],
[/^not smaller$/,(m)=>`pas plus petit`],
[/^(.*) -> (.*) \((\d+)% smaller\)$/,(m)=>{const fr=(x)=>x.replace(/\b(\d+)\.(\d+)\s*(MB|KB|GB)\b/g,(a,n,d,u)=>`${n},${d} ${u==='KB'?'Ko':u==='GB'?'Go':'Mo'}`);return `${fr(m[1])} -> ${fr(m[2])} (${m[3]} % plus petit)`}],
[/^(.*) -> (.*) \(not smaller\)$/,(m)=>`${m[1]} -> ${m[2]} (pas plus petit)`],
[/^Pages: (\d+)$/,(m)=>`Pages : ${m[1]}`],
[/^Page 1 size: (.*)$/,(m)=>`Taille de la page 1 : ${m[1]}`],
[/^Title: (.*)$/,(m)=>`Titre : ${m[1]}`],
[/^Author: (.*)$/,(m)=>`Auteur : ${m[1]}`],
[/^File size: (.*)$/,(m)=>`Taille du fichier : ${m[1]}`],
[/^Type: (.*)$/,(m)=>`Type : ${m[1]}`],
[/^Duration: (.*)$/,(m)=>`Durée : ${m[1]}`],
[/^Dimensions: (.*)$/,(m)=>`Dimensions : ${m[1]}`],
[/^Last modified: (.*)$/,(m)=>`Modifié le : ${m[1]}`],
[/^ffmpeg failed \(exit (\d+)\)/,(m)=>`ffmpeg a échoué (code ${m[1]})`],
[/^A background task failed: (.*)$/,(m)=>`Une tâche en arrière-plan a échoué : ${m[1]}`],
[/^(\d+) (?:chars?|characters?), (\d+) words?$/,(m)=>`${m[1]} caractères, ${m[2]} mots`],
[/^(\d+) words?, (\d+) chars$/,(m)=>`${m[1]} mots, ${m[2]} caractères`],
[/^([A-Z0-9]{2,6}) to ([A-Z0-9]{2,6})$/,(m)=>`${m[1]} en ${m[2]}`],
[/^Video to ([A-Z0-9]{2,6}) \(([^)]+)\)$/,(m)=>`Vidéo en ${m[1]} (${m[2]})`],
[/^Video to ([A-Z0-9]{2,6})$/,(m)=>`Vidéo en ${m[1]}`],
[/^Convert ([A-Z0-9]{2,6}) audio to ([A-Z0-9]{2,6})\.$/,(m)=>`Convertir l'audio ${m[1]} en ${m[2]}.`],
[/^Convert ([A-Z0-9]{2,6}) video to ([A-Z0-9]{2,6})\.$/,(m)=>`Convertir la vidéo ${m[1]} en ${m[2]}.`],
[/^Extract the audio of an? ([A-Z0-9]{2,6}) video as an? ([A-Z0-9]{2,6}) file\.$/,(m)=>`Extraire l'audio d'une vidéo ${m[1]} en fichier ${m[2]}.`],
[/^Extract the audio of any video \(([^)]+)\) as ([A-Z0-9]{2,6})\.$/,(m)=>`Extraire l'audio de n'importe quelle vidéo (${m[1]}) en ${m[2]}.`],
[/^Extract the audio of a video as ([A-Z0-9]{2,6})\.$/,(m)=>`Extraire l'audio d'une vidéo en ${m[1]}.`],
[/^Choose a file first$/,(m)=>'Choisissez d\'abord un fichier'],
[/^What was tried:$/,(m)=>'Ce qui a été essayé :'],
[/^([\d.]+) ([A-Za-z ]+?) = ([\d.]+) ([A-Za-z ]+)$/,(m)=>{const u=(x)=>t(x.trim());return `${m[1].replace('.',',')} ${u(m[2])} = ${m[3].replace('.',',')} ${u(m[4])}`}],
[/^Quality ([\d.]+), max (\d+)px: (.*) \((smaller|not smaller)\)$/,(m)=>`Qualité ${m[1].replace('.',',')}, max ${m[2]} px : ${m[3]} (${m[4]==='smaller'?'plus petit':'pas plus petit'})`],
[/^(\w+) quality ([\d.]+), max (\d+)px \(format: (\w+)\)\.$/,(m)=>`Qualité ${m[1]} ${m[2].replace('.',',')}, max ${m[3]} px (format : ${m[4]}).`],
[/^(\d+) pages?$/,(m)=>`${m[1]} page(s)`],
[/^Working\.\.\.$/,(m)=>'Traitement...']
];

// tool names and descriptions (filled by i18n-tools.js), panel strings (i18n-strings.js)
const TOOLN=window.I18N_TOOLN||{};const TOOLD=window.I18N_TOOLD||{};
const STR=window.I18N_STR||{};

let lang='en';
function detect(){
 try{const saved=localStorage.getItem('lk-lang');if(saved==='fr'||saved==='en')return saved}catch(e){}
 const ls=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||'']).map(x=>String(x).toLowerCase());
 if(ls.some(x=>x.startsWith('fr')))return 'fr';
 if(ls.some(x=>x.startsWith('en')))return 'en';
 return 'fr'; // French when the browser language tells us nothing useful
}
function t(s){
 if(lang!=='fr'||typeof s!=='string'||!s)return s;
 if(Object.prototype.hasOwnProperty.call(FR,s))return FR[s];
 if(Object.prototype.hasOwnProperty.call(STR,s))return STR[s];
 if(Object.prototype.hasOwnProperty.call(TOOLN,s))return TOOLN[s];
 if(Object.prototype.hasOwnProperty.call(TOOLD,s))return TOOLD[s];
 for(const [re,fn] of PAT){const m=s.match(re);if(m)return fn(m)}
 return s;
}
const cat=c=>lang==='fr'?(CAT[c]||c):c;
const toolName=n=>t(n), toolDesc=d=>t(d);
// search: match in both languages
function haystack(o){
 const base=[o.n,o.d,o.cat,o.kw||''].join(' ');
 if(lang!=='fr')return base.toLowerCase();
 const fr=[TOOLN[o.n]||'',TOOLD[o.d]||'',CAT[o.cat]||'',o.n,o.d].join(' ');
 return (base+' '+fr).toLowerCase();
}

// ---- DOM translation
const SKIP='textarea,pre,code,script,style,[data-nofr],.stage,.annwrap';
const skipNode=(el)=>!!(el.closest&&el.closest(SKIP))||(el.tagName==='OPTION'&&!el.hasAttribute('value'));
function trAttr(el){
 for(const a of ['placeholder','title','aria-label']){
  const v=el.getAttribute&&el.getAttribute(a);
  if(v){const nv=t(v);if(nv!==v)el.setAttribute(a,nv)}
 }
}
function translate(root){
 if(lang!=='fr'||!root)return;
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null);
 const nodes=[];let n;
 while((n=w.nextNode()))nodes.push(n);
 for(const node of nodes){
  const p=node.parentElement;if(!p||skipNode(p))continue;
  const s=node.nodeValue;if(!s||!/[A-Za-z]{2}/.test(s))continue;
  const trimmed=s.trim();if(!trimmed)continue;
  let r=t(trimmed);
  if(r===trimmed&&trimmed.includes('\n')){r=trimmed.split('\n').map(l=>t(l)).join('\n')}
  if(r!==trimmed){const lead=(s.match(/^\s*/)||[''])[0],trail=(s.match(/\s*$/)||[''])[0];node.nodeValue=lead+r+trail}
 }
 if(root.querySelectorAll){
  for(const el of root.querySelectorAll('[placeholder],[title],[aria-label]'))trAttr(el);
  if(root.matches&&root.matches('[placeholder],[title],[aria-label]'))trAttr(root);
  // default field values coming from the tool definitions (translated once, never over user input)
  for(const el of root.querySelectorAll('input[type=text],input[type=search],input:not([type])')){
   if(el.dataset.lkt||el===document.activeElement)continue;
   const v=el.value;if(!v)continue;
   const nv=t(v);if(nv!==v){el.value=nv;el.dataset.lkt='1'}
  }
 }
}
let pending=false;
const mo=new MutationObserver(()=>{
 if(lang!=='fr'||pending)return;pending=true;
 requestAnimationFrame(()=>{pending=false;translate(document.body)});
});
function refreshChrome(){
 document.documentElement.lang=lang;
 document.title=t('LocalKit - free file tools, 100% in your browser');
 const b=document.getElementById('lang');
 if(b){b.textContent=lang==='fr'?'EN':'FR';b.title=lang==='fr'?'Switch to English':'Passer en français';b.setAttribute('aria-label',lang==='fr'?'Switch to English':'Passer en français')}
 const fa=document.querySelector('footer a');
 if(fa){fa.href=lang==='fr'?'README.fr.md':'README.md';fa.textContent=t('What each file type supports')}
 const s=document.querySelector('#splash .sp-txt');if(s)s.textContent=t('Loading tools...');
 const sp=document.querySelector('#splash');if(sp)sp.setAttribute('aria-label',t('Loading LocalKit'));
}
function setLang(l,opts){
 lang=(l==='fr'?'fr':'en');
 try{localStorage.setItem('lk-lang',lang)}catch(e){}
 refreshChrome();
 translate(document.body);
 // re-render pieces built from data (names/descriptions/chips/count)
 try{window.renderDir&&window.renderDir()}catch(e){}
 try{
  if(window.lk4tabs)for(const w of window.lk4tabs){
   const n=toolName(w.t.n);const tn=w.tab.querySelector('.wtn');if(tn)tn.textContent=n;w.tab.title=n;
  }
  const on=window.lk4tabs&&window.lk4tabs.find(x=>x.tab.classList.contains('on'));
  if(on&&window.lk4activate)window.lk4activate(on);
 }catch(e){}
 if(!(opts&&opts.silent))translate(document.body);
}
function init(){
 lang=detect();
 refreshChrome();
 translate(document.body);
 mo.observe(document.body,{childList:true,subtree:true,characterData:true});
 const b=document.getElementById('lang');
 if(b)b.addEventListener('click',()=>setLang(lang==='fr'?'en':'fr'));
 // keep the splash label right when the app boots
 document.addEventListener('lk-ready',()=>{translate(document.body)});
}
return {t,toolName,toolDesc,cat,haystack,setLang,translate,init,get lang(){return lang},
        get dict(){return {FR,STR,TOOLN,TOOLD}}};
})();
