import {world} from './worlds.js';
import {countTasks} from './state.js';
const data=`hi|हिन्दी|नमस्ते|स्ट्रीक|दिन|अंक|काम|कैसे खेलें|Today में Start reset दबाएँ। पहेली हल करें, थोड़ा रुकें और अपनी आदत पूरी करके Mark done दबाएँ।|हर दिन तीनों काम पूरे करें। एक दिन छूटने पर गिनती फिर शुरू होती है।|समझ नहीं आया। नीचे कोई विषय चुनें।
gu|ગુજરાતી|નમસ્તે|સ્ટ્રીક|દિવસ|પોઇન્ટ|કામ|કેવી રીતે રમવું|Today માં Start reset દબાવો. કોયડો ઉકેલો, થોડો વિરામ લો અને તમારી આદત પૂરી કરીને Mark done દબાવો.|રોજ ત્રણેય કામ પૂરાં કરો. એક દિવસ ચૂકી જશો તો ગણતરી ફરી શરૂ થશે.|મને સમજાયું નહીં. નીચેનો કોઈ વિષય પસંદ કરો.
zh|中文|你好|连续打卡|天|积分|任务|怎么玩|在 Today 点击 Start reset，解开谜题，休息片刻，完成习惯后点击 Mark done。|每天完成全部三项任务。漏掉一天就要重新计数。|我没听懂，请选择下面的话题。
bn|বাংলা|নমস্কার|স্ট্রিক|দিন|পয়েন্ট|কাজ|কীভাবে খেলব|Today থেকে Start reset চাপুন। ধাঁধা সমাধান করে বিরতি নিন। অভ্যাসটি শেষ করে Mark done চাপুন।|প্রতিদিন তিনটি কাজই করুন। এক দিন বাদ গেলে গণনা আবার শুরু হবে।|বুঝতে পারিনি। নিচে একটি বিষয় বেছে নিন।
mr|मराठी|नमस्कार|सलग|दिवस|गुण|कामे|कसे खेळायचे|Today मध्ये Start reset दाबा. कोडे सोडवा, थोडे थांबा आणि सवय पूर्ण करून Mark done दाबा.|रोज तिन्ही कामे करा. एक दिवस चुकला तर मोजणी पुन्हा सुरू होते.|समजले नाही. खाली विषय निवडा.
ta|தமிழ்|வணக்கம்|தொடர்ச்சி|நாட்கள்|புள்ளிகள்|பணிகள்|எப்படி விளையாடுவது|Today இல் Start reset அழுத்தவும். புதிரைத் தீர்த்து ஓய்வெடுங்கள். பழக்கத்தை முடித்து Mark done அழுத்தவும்.|தினமும் மூன்று பணிகளையும் முடிக்கவும். ஒரு நாள் தவறினால் எண்ணிக்கை மீண்டும் தொடங்கும்.|புரியவில்லை. கீழே ஒரு தலைப்பைத் தேர்வு செய்யவும்.
te|తెలుగు|నమస్కారం|వరుస|రోజులు|పాయింట్లు|పనులు|ఎలా ఆడాలి|Today లో Start reset నొక్కండి. పజిల్ పూర్తి చేసి విరామం తీసుకోండి. అలవాటు పూర్తి చేసి Mark done నొక్కండి.|రోజూ మూడు పనులూ చేయండి. ఒక రోజు తప్పితే లెక్క మళ్లీ మొదలవుతుంది.|అర్థం కాలేదు. కింద ఒక అంశం ఎంచుకోండి.
kn|ಕನ್ನಡ|ನಮಸ್ಕಾರ|ಸತತ|ದಿನಗಳು|ಅಂಕಗಳು|ಕೆಲಸಗಳು|ಆಡುವುದು ಹೇಗೆ|Today ನಲ್ಲಿ Start reset ಒತ್ತಿ. ಒಗಟು ಬಿಡಿಸಿ ವಿರಾಮ ತೆಗೆದುಕೊಳ್ಳಿ. ಅಭ್ಯಾಸ ಮುಗಿಸಿ Mark done ಒತ್ತಿ.|ಪ್ರತಿದಿನ ಮೂರು ಕೆಲಸಗಳನ್ನೂ ಮಾಡಿ. ಒಂದು ದಿನ ತಪ್ಪಿದರೆ ಎಣಿಕೆ ಮತ್ತೆ ಶುರುವಾಗುತ್ತದೆ.|ಅರ್ಥವಾಗಲಿಲ್ಲ. ಕೆಳಗೆ ವಿಷಯ ಆಯ್ಕೆ ಮಾಡಿ.
ml|മലയാളം|നമസ്കാരം|തുടർച്ച|ദിവസം|പോയിന്റുകൾ|ജോലികൾ|എങ്ങനെ കളിക്കാം|Today ൽ Start reset അമർത്തുക. പസിൽ തീർത്ത് വിശ്രമിക്കുക. ശീലം പൂർത്തിയാക്കി Mark done അമർത്തുക.|ദിവസവും മൂന്ന് ജോലികളും ചെയ്യുക. ഒരു ദിവസം വിട്ടാൽ എണ്ണൽ വീണ്ടും തുടങ്ങും.|മനസ്സിലായില്ല. താഴെ ഒരു വിഷയം തിരഞ്ഞെടുക്കുക.
pa|ਪੰਜਾਬੀ|ਸਤ ਸ੍ਰੀ ਅਕਾਲ|ਲਗਾਤਾਰ|ਦਿਨ|ਅੰਕ|ਕੰਮ|ਕਿਵੇਂ ਖੇਡੀਏ|Today ਵਿੱਚ Start reset ਦਬਾਓ। ਬੁਝਾਰਤ ਹੱਲ ਕਰਕੇ ਥੋੜ੍ਹਾ ਰੁਕੋ। ਆਦਤ ਪੂਰੀ ਕਰਕੇ Mark done ਦਬਾਓ।|ਰੋਜ਼ ਤਿੰਨੇ ਕੰਮ ਕਰੋ। ਇੱਕ ਦਿਨ ਛੁੱਟਣ ’ਤੇ ਗਿਣਤੀ ਮੁੜ ਸ਼ੁਰੂ ਹੁੰਦੀ ਹੈ।|ਸਮਝ ਨਹੀਂ ਆਈ। ਹੇਠਾਂ ਵਿਸ਼ਾ ਚੁਣੋ।
or|ଓଡ଼ିଆ|ନମସ୍କାର|ଲଗାତାର|ଦିନ|ପଏଣ୍ଟ|କାମ|କିପରି ଖେଳିବେ|Today ରେ Start reset ଦବାନ୍ତୁ। ପଜଲ୍ ସମାଧାନ କରି ବିରତି ନିଅନ୍ତୁ। ଅଭ୍ୟାସ ସାରି Mark done ଦବାନ୍ତୁ।|ପ୍ରତିଦିନ ତିନୋଟି କାମ କରନ୍ତୁ। ଦିନେ ଛାଡ଼ିଲେ ଗଣନା ପୁଣି ଆରମ୍ଭ ହେବ।|ବୁଝିପାରିଲି ନାହିଁ। ତଳେ ଏକ ବିଷୟ ବାଛନ୍ତୁ।
ur|اردو|سلام|مسلسل|دن|پوائنٹس|کام|کیسے کھیلیں|Today میں Start reset دبائیں۔ پہیلی حل کریں، وقفہ لیں اور عادت مکمل کرکے Mark done دبائیں۔|روز تینوں کام کریں۔ ایک دن چھوٹنے پر گنتی دوبارہ شروع ہوتی ہے۔|سمجھ نہیں آیا۔ نیچے موضوع منتخب کریں۔
es|Español|Hola|Racha|días|Puntos|Tareas|Cómo jugar|Pulsa Start reset en Today. Resuelve el reto, descansa y pulsa Mark done al terminar tu hábito.|Completa las tres tareas a diario. Si pierdes un día, la cuenta vuelve a cero.|No entendí. Elige un tema abajo.
fr|Français|Bonjour|Série|jours|Points|Tâches|Comment jouer|Dans Today, touche Start reset. Résous une énigme, fais une pause et touche Mark done après ton activité.|Termine les trois tâches chaque jour. Un jour manqué remet le compteur à zéro.|Je ne comprends pas. Choisis un sujet ci-dessous.
pt|Português|Olá|Sequência|dias|Pontos|Tarefas|Como jogar|Em Today, toque em Start reset. Resolva o desafio, descanse e toque em Mark done após cumprir o hábito.|Complete as três tarefas por dia. Se perder um dia, a contagem recomeça.|Não entendi. Escolha um assunto abaixo.
ar|العربية|مرحباً|سلسلة|أيام|نقاط|مهام|كيف ألعب|اضغط Start reset في Today، حل اللغز وخذ استراحة ثم اضغط Mark done بعد إتمام عادتك.|أكمل المهام الثلاث يومياً. إذا فاتك يوم يبدأ العد من جديد.|لم أفهم. اختر موضوعاً أدناه.
ru|Русский|Привет|Серия|дней|Очки|Задания|Как играть|В Today нажми Start reset. Реши задачу, отдохни и нажми Mark done после выполнения привычки.|Выполняй все три задания ежедневно. Пропуск дня обнуляет серию.|Не понимаю. Выбери тему ниже.
ja|日本語|こんにちは|連続|日|ポイント|タスク|遊び方|Today で Start reset を押し、パズルを解いて休憩。習慣を実行したら Mark done を押します。|毎日3つのタスクを完了しましょう。1日休むと連続記録がリセットされます。|下から話題を選んでください。
de|Deutsch|Hallo|Serie|Tage|Punkte|Aufgaben|Spielanleitung|Tippe in Today auf Start reset. Löse das Rätsel, mach eine Pause und tippe nach deiner Übung auf Mark done.|Erledige jeden Tag alle drei Aufgaben. Ein verpasster Tag setzt die Serie zurück.|Wähle bitte unten ein Thema.
id|Bahasa Indonesia|Halo|Beruntun|hari|Poin|Tugas|Cara bermain|Ketuk Start reset di Today. Pecahkan teka-teki, istirahat, lalu ketuk Mark done setelah melakukan kebiasaanmu.|Selesaikan tiga tugas setiap hari. Jika melewatkan sehari, hitungan dimulai ulang.|Pilih topik di bawah ini.`.split('\n').map(r=>r.split('|'));
const packs=Object.fromEntries(data.map(r=>[r[0],r]));
let mode='auto',current='en';
try{mode=localStorage.getItem('frosta-lang')||mode}catch{}
export function followLanguage(lang){mode=lang==='en'?'auto':lang;current=lang;try{localStorage.setItem('frosta-lang',mode)}catch{}}
export function languages(select,refresh){
 for(const [id,label] of [['auto','Auto'],['en','English'],...data])select.add(new Option(label,id));
 select.value=mode;
 select.onchange=()=>{mode=select.value;current=mode==='auto'?'en':mode;try{localStorage.setItem('frosta-lang',mode)}catch{}refresh()};
}
export function prompts(){
 const r=packs[mode==='auto'?current:mode];
 return r?[r[3],r[5],r[6],r[7]]:null;
}
const detect=[['gu',/[઀-૿]|\b(mara|mari|kem|ketla|ketli|chhe|che|ramvu)\b/],['mr',/माझ|आहे|किती|खेळ|सलग|नमस्कार/],['hi',/[ऀ-ॿ]|\b(meri|mera|mere|kitni|kitne|kaise|hai|kya|namaste|khelu)\b/],['bn',/[ঀ-৿]/],['ta',/[஀-௿]/],['te',/[ఀ-౿]/],['kn',/[ಀ-೿]/],['ml',/[ഀ-ൿ]/],['pa',/[਀-੿]/],['or',/[଀-୿]/],['ur',/[ٹڈڑںھےپچگک]|مسلسل|کام/],['ar',/[؀-ۿ]/],['ja',/[ぁ-ヿ]|連続/],['zh',/[一-鿿]/],['ru',/[а-яё]/],['es',/hola|racha|puntos|tareas|jugar/],['fr',/bonjour|série|jouer|tâches|mes points/],['pt',/olá|sequência|pontos|tarefas|jogar/],['de',/hallo|punkte|aufgaben|spiel|serie/],['id',/halo|beruntun|tugas|bermain|\bpoin\b/],['en',/\b(hello|my|what|how|tell|please)\b/]];
export function localReply(input,s){
 const q=input.trim().toLowerCase().replace(/\b(maru|maruṃ|maaru|maari|maara|mane|hu|kai rite|kevi rite|ketlu|kemnu|chhe|6e|chhu|thayu|karvu|ramu)\b/g,'kem').replace(/\b(stik|strik|streek|streaks)\b/g,'streak');
 const id=mode==='auto'?(detect.find(([,re])=>re.test(q))?.[0]||current):mode;
 current=id;
 const r=packs[id];if(!r)return null;
 const has=i=>q.includes(r[i].toLowerCase());
 const w=world(s);
 let text;
 if(/kal|gaikale|gai kale|yesterday|history|પહેલા|ગઈકાલ|इतिहास|कल|昨天/.test(q)&&['gu','hi','zh'].includes(id))text={gu:'My world ખોલો. કૅલેન્ડરમાં તારીખ દબાવો. જૂના મહિના માટે Previous દબાવો.',hi:'My world में कैलेंडर पर तारीख चुनें। पिछले महीने के लिए Previous दबाएँ।',zh:'打开 My world，点日历上的日期。点击 Previous 查看上个月。'}[id];
 else if(/(ramat|ramvu|ramu|khel|play|start|sharu|saru)/.test(input.toLowerCase()))text=r[8];
 else if(has(3)||has(4)&&id!=='ja'||/streak|steak|सिलसिला|स्ट्रिक|स्ट्रीक|સળંગ|સ્ટ્રિક|连续|打卡|连胜|строк|серию/.test(q))text=r[3]+' · '+s.kindStreak+' '+r[4]+'\n'+r[9];
 else if(has(5)||/point|reward|world|पॉइंट|पॉइंट्स|प्वाइंट|इनाम|પોઈન્ટ|ગુણ|ઇનામ|分数|奖励|世界/.test(q))text=w.name+' · '+w.points+' '+r[5]+'\n'+(w.stage<w.levels.length?w.points+' / '+w.levels[w.stage]+' → '+w.items[w.stage]:'✓');
 else if(has(6)||/tasks?|today|aaj|आज|लक्ष्य|આજ|કાર્ય|今天|任务/.test(q))text=r[6]+' ✓ '+countTasks(s.daily)+'/3\n'+r[9];
 else if(has(7)||/play|start|khel|ramvu|help|खेल|शुरू|मदद|રમ|શરૂ|મદદ|玩|开始|遊び|играть/.test(q))text=r[8];
 else if(has(2)||/^(hi|hello|namaste|kem cho|hola|مرحبا|नमस्ते|હાય|નમસ્કાર|হ্যালো)[! ?.]*$/.test(q))text=r[2]+'! ❄ Frosta\n'+r[8];
 else if(/joke|चुटकुल|मजाक|જોક|મજાક|笑话/.test(q))text={hi:'फोन सोने क्यों गया? उसे रिचार्ज होना था!',gu:'ફોન સૂવા કેમ ગયો? એને રિચાર્જ થવું હતું!',zh:'手机为什么去睡觉？因为它要充电！'}[id];
 return {text:text||r[10],report:!text,lang:id};
}
const fun={
gu:['ફોન કેમ સૂઈ ગયો? એને રિચાર્જ થવું હતું!','ઘડિયાળ દોડી કેમ નહીં? એના તો ફક્ત કાંટા છે!','મેં એલાર્મને કહ્યું કે પાંચ મિનિટ આપ. એણે આખો કલાક આપી દીધો!','ફ્રિજ ખોલતાં લાઇટ કેમ થાય? ગઈ કાલે જે નહોતું એ આજે પણ નથી એ બતાવવા!','ગણિતનું પુસ્તક ઉદાસ કેમ હતું? બહુ બધા પ્રશ્નો હતા!','શૂન્યએ આઠને શું કહ્યું? પટ્ટો તો સરસ છે!','મારો ફોન કહે છે જગ્યા ખાલી કર. મેં એને ટેબલ પર એકલો મૂકી દીધો!','મેં આળસ છોડવાનું નક્કી કર્યું છે. કાલથી!'],
hi:['फोन सोने क्यों गया? उसे रिचार्ज होना था!','शून्य ने आठ से क्या कहा? बेल्ट अच्छी है!','गणित की किताब उदास क्यों थी? बहुत सारी समस्याएँ थीं!','मैंने आलस छोड़ने का फैसला कर लिया है। कल से!','फोन बोला जगह खाली करो। मैंने उसे अकेले कमरे में रख दिया!','कंप्यूटर को ठंड क्यों लगी? सारी विंडोज़ खुली थीं!','मेरे तकिए ने पाँच मिनट की नींद को दो घंटे में बदल दिया।','अलार्म बजा तो मैंने कहा तुम उठो, मैं आता हूँ!'],
zh:['手机为什么去睡觉？因为它要充电！','零对八说什么？你的腰带真好看！','数学书为什么难过？它有太多问题了！','电脑为什么怕冷？因为开了太多窗口！']};
const cursor={};
export function funny(input){
 const q=input.toLowerCase();
 if(!/\b(jokes?|funny|laugh|jok|jox|chutkula)\b|જોક|મજાક|चुटकुल|मजाक|笑话/.test(q))return null;
 const id=mode==='auto'?(/gujarati|[઀-૿]|kaho|sambhlav|kehjo/.test(q)?'gu':/hindi|[ऀ-ॿ]|sunao|batao/.test(q)?'hi':/笑话/.test(q)?'zh':/tell|joke in english/.test(q)?'en':current):mode;
 if(!fun[id])return null;
 current=id;cursor[id]=(cursor[id]||0)+1;return fun[id][(cursor[id]-1)%fun[id].length]
}
