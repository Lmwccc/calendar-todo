"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  addDays,
  subDays,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
  isSameMonth,
  isSameDay,
  getDate,
  differenceInDays,
  parseISO,
  getHours,
  isWithinInterval,
} from "date-fns";
import { zhCN } from "date-fns/locale";
import { supabase } from "@/lib/supabaseClient";
import { Solar, Lunar, HolidayUtil } from "lunar-javascript";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { createWorker } from "tesseract.js";
import Sidebar from "@/components/Sidebar";
import DailySchedule from "@/components/DailySchedule";

// --- 缂傚倸鍊搁崐鎼佸磹閹间礁纾归柟闂寸绾惧綊鏌熼梻瀵割槮缁炬儳缍婇弻鐔兼⒒鐎靛壊妲紒鐐劤缂嶅﹪寮婚悢鍏尖拻閻庨潧澹婂Σ顔剧磼閻愵剙鍔ょ紓宥咃躬瀵鎮㈤崗灏栨嫽闁诲酣娼ф竟濠偽ｉ鍓х＜闁绘劦鍓欓崝銈囩磽瀹ュ拑韬€殿喖顭烽幃銏ゅ礂鐏忔牗瀚介梺璇查叄濞佳勭珶婵犲伣锝夘敊閸撗咃紲闂佺粯鍔﹂崜娆撳礉閵堝洨纾界€广儱鎷戦煬顒傗偓娈垮枛椤兘骞冮姀銈呯閻忓繑鐗楃€氫粙姊虹拠鏌ュ弰婵炰匠鍕彾濠电姴浼ｉ敐澶樻晩闁告挆鍜冪床闂備胶绮崝锕傚礈濞嗘挸绀夐柕鍫濇川绾剧晫鈧箍鍎遍幏鎴︾叕椤掑倵鍋撳▓鍨灈妞ゎ厾鍏橀獮鍐閵堝懐顦ч柣蹇撶箲閻楁鈧矮绮欏铏规嫚閺屻儱寮板┑鐐板尃閸曨厾褰炬繝鐢靛Т娴硷綁鏁愭径妯绘櫓闂佸憡鎸嗛崪鍐簥闂傚倷娴囬鏍垂鎼淬劌绀冮柨婵嗘閻﹂亶姊婚崒娆掑厡妞ゃ垹锕ら埢宥夊即閵忕姷顔夐梺鎼炲労閸撴瑩鎮橀幎鑺ョ厸闁告劑鍔庢晶鏇犵磼閳ь剟宕橀埞澶哥盎闂婎偄娲ゅù鐑剿囬敃鈧湁婵犲﹤鐗忛悾娲煛鐏炶濡奸柍瑙勫灴瀹曞崬鈻庤箛鎾寸槗缂傚倸鍊烽梽宥夊礉鎼达絽鍨濇い鏍仜妗呴梺鍛婃处閸ㄦ壆绮婚幎鑺ュ€甸柨婵嗙凹缁ㄨ棄霉閻樿崵鐣烘慨濠冩そ濡啫鈽夊▎鎰€烽梺璇插閻噣宕￠幎鑺ュ仒妞ゆ洍鍋撶€规洖鐖奸、妤佸緞鐎ｎ偅鐝曢梻鍌欒兌绾爼宕滃┑瀣仭鐟滄柨鐣烽姀銈庢晬闁绘劗琛ラ幏缁樼箾鏉堝墽鍒伴柟璇х節楠炲棝宕奸妷锕€浠╁┑顔筋焽閸樠勭閹殿喒鍋撶憴鍕缂佽鐗撻悰顔锯偓锝庡枟閺呮繈鏌嶈閸撴稓鍒掓繝姘唨妞ゆ挾鍠撻崢顏堟椤愩垺鎼愭い鎴濇嚇閸┾偓妞ゆ帊鐒︾粈鍐倵闂堟稏鍋㈤柟顔规櫇缁辨帒螣閻撳骸绠為梻鍌欑閹碱偄煤閵娾晛绐楅幖娣妽閸婂爼鏌ｉ弬鍨倯闁绘挻娲熼弻鏇熺箾閸喖濮堕梺缁樻尭閵堟悂寮婚悢纰辨晬婵°倐鍋撳ù婊呭亾娣囧﹪鎮欓鍕ㄥ亾閺囩姵宕查柟鎵閸嬪鏌涢埄鍐噮濞戞挸绉归弻锛勪沪鐠囨彃濮曢梺缁樻尰閻熴儵婀侀梺缁樻尭濞寸兘骞楅悩宕囩闁瑰啿鍢茬€氼喚绮绘ィ鍐╃厱妞ゆ劦鍋勬禍婊勵殽閻愬澧柕鍥у椤㈡棃宕熼锝嗩啋濠电姴鐥夐妶鍛帿闂佽鍨卞Λ鍐垂閹呮殾闁搞儴娉涢弲锝嗙節閻㈤潧啸闁轰焦鎮傚畷鎴︽偄閻撳宫銉╂倵閿濆骸澧€规洖寮剁换婵嬫濞戝崬鍓抽悗瑙勬尫缁€渚€鍩為幋锔藉亹闁圭粯甯婄花浠嬫⒑缂佹ɑ灏柛搴ｆ暬瀵鈽夐姀鈺傛櫇闂侀潧鐗嗛幊蹇涙偟閳ユ枼鏀介柍钘夋娴滄粓鏌涢悤浣镐喊闁糕晝鍋ら獮瀣晜閽樺鍋撻悜鑺ョ厸濠㈣泛顑呴悘鈺伱归悩娈跨劸妞ゎ亜鍟存俊鑸垫償閳ュ磭顔愰梺璇插绾板秴顭垮鈧、姘舵晲婢跺﹦顔掑銈嗘⒒閳峰牆顭囨繝鍥ㄢ拺闁规儼濮ら弳婊堟煕鐎ｎ偅宕岄柡宀€鍠栭弻銊р偓锝庡亖娴犮垽姊洪崫鍕槵闁告挻绻傞銉╁礋椤撴繃鍕冮梺鐟扮摠鐢宕熼崘銊㈡斀闁绘﹩鍠栭悘顕€鏌熼搹顐ｅ碍閾荤偞绻濋棃娑虫敾妞ゃ儯鍊濆缁樻媴閻熼偊鍤嬮梺鍝勮閸旀垿鏁愰悙鍝勫嵆闁绘柧璀﹀ú绋库攽閻樿宸ラ柣妤€锕幃鈥斥枎閹炬潙鈧灚绻涢幋鐐垫噽闁绘帞鏅槐鎺楁偐瀹曞洤鈷岄梺鍝勬湰閻╊垶骞冮埡鍛闁归偊鍘奸悘鎾煏閸℃鏆ｅ┑锛勫厴閸╋繝宕掑锝呬壕濡炲绨堕崑鎾绘偡閺夋妫岄梺鍝ュУ椤ㄥ﹪宕洪姀銈呴唶婵犮埄浜濆Λ鍐箖閳哄懏顥堟繛鎴烆殕閸曞啴姊绘担铏瑰笡妞ゃ劌妫濋妴鍐╃節閸モ晛绁﹂棅顐㈡处缁嬫垵顔忓┑瀣厸濠㈣泛顑呴悘锝囩磼閸楃偟鍩ｆ慨濠冩そ濡啫鈽夊畷鍥╊攨闂備礁鎲″ú锕傚储閹规劏鍙洪梻鍌氬€搁崐鎼佸磹閹间礁纾归柟闂寸绾剧懓顪冪€ｎ亝鎹ｉ柣顓炴闇夐柨婵嗘噺鐠愶繝鏌ｅ┑濠冪【闁宠鍨块幃鈺呭矗婢跺鍊风紓浣哄亾閸庢娊鈥﹂悜钘夎摕婵炴垶菤濡插牓鏌涘Δ鍐ㄤ户濞寸媭鍙冮幃妤冩喆閸曨剛顦ㄩ梺缁樻惈缁绘繂顕ｇ拠娴嬫闁靛繒濮村畵鍡涙⒑闂堟侗鐒鹃柛搴ゆ珪缁傛帡顢橀姀鈾€鎷虹紓浣割儐椤戞瑩宕曞畝鍕厸闁告侗鍨伴埢鍫⑩偓娈垮枦椤曆囧煡婢跺á鐔兼煥鐎ｎ偅婢戦梻鍌欒兌绾爼宕滃┑瀣ㄢ偓鍐疀閺冨偆娴勯梻渚囧墮缁夌敻鍩涢幋锔藉仩婵炴垶宸婚崑鎾诲礂閸涱収妫滃┑鐘垫暩閸嬫盯顢氶鐔稿弿闁圭虎鍣弫鍕煕濞戝崬鐏ｅ☉鎾崇Ч閺岀喖骞嗛弶鍟冩捇鏌ｉ幘瀵告噰闁哄瞼鍠栭、娑橆煥閸愮偓姣夋俊鐐€戦崕閬嵥囬柆宥嗗剦妞ゅ繐鐗嗙粻姘辨喐韫囨洜鐭撴繛宸簼閻撴稓鈧厜鍋撻柍褜鍓熷畷浼村冀椤撶姴绁﹂梺纭呮彧缁犳垹绮诲☉娆嶄簻闁圭儤鍨甸埀顒€鎽滈弫顕€骞愭惔婵堢畾闂佺粯鍔︽禍婊堝焵椤掍胶澧电€规洘绻堥獮鎺楀棘閸喚浜版繝鐢靛仜濡瑩骞愰幖浣瑰珔闁绘棁銆€閸嬫捇鐛崹顔煎濡炪倧瀵岄崹浼村极椤曗偓濮婄粯鎷呴悷閭﹀殝闂佸搫琚崝宥夊疾閼哥數顩烽悗锝庡亜娴犳帒顪冮妶鍡樼５闁稿鎸婚幈銊︾節閸愨斂浠㈠Δ鐘靛仦閸旀牠骞嗛弮鍫熸櫜闁搞儮鏅滃▓濂告⒒閸屾瑨鍏岀紒顕呭灦閵嗗啴宕ㄩ妤€浜炬慨妯煎帶楠炴绱掗纰卞剰妞ゆ挸銈稿畷鐓庘槈濡や胶娼栭梻鍌欑濠€閬嶅磿閵堝绠板Δ锝呭暙閸屻劑鏌ｉ姀鐘冲暈闁抽攱鍨圭槐鎾存媴婵埈浜幃姗€鏁冮崒娑氬弳濠殿喗顭堥崺鏍偂閻旇偐鍙撻柛銉戝秵鏁惧┑鐐叉噹濡繈寮婚弴銏犵倞鐟滃秹顢旈鐘亾濞堝灝娅橀柛锝忕秮瀹曟椽鍩€椤掍降浜滈柟鐑樺灥椤忊晝绱掗埀顒佸緞鐎ｎ剛顔曢梺绯曞墲钃遍悘蹇ｅ弮閺岋箓宕橀鍕亪闂佸搫琚崝宀勫煘閹达箑骞㈡慨妤€妫欓敍渚€姊绘担渚劸婵炲鍏樺畷浼村冀椤撶偠鎽曢梺鍝勬祫缁辨洟鎮块埀顒佺節閻㈤潧孝闁哥噥鍋勯埢宥咁潩椤撶姷鐦堝┑鐐茬墕閻忔繈寮稿☉娆戠鐎瑰壊鍠栭獮鏍ㄣ亜椤愩垻绠荤€规洦鍋婂畷鐔碱敇閻斿壊鍟庨梻鍌欑劍閹爼宕曢弶鎴旀灃婵炴垯鍨圭粈澶愭煕閳╁啰鈯曢柍閿嬪灩缁辨帞鈧綆浜滈惃锟犳煛閳ь剟鎳￠妶鍥╋紲闁荤姴娲╃亸娆愭櫠閿曗偓閳规垿鍨惧畷鍥ㄦ喖缂備焦顨堥崰鏍春閳ь剚銇勯幒鍡椾壕濡炪倖娲╃紞渚€銆佸璺虹劦妞ゆ巻鍋撻柣锝囧厴閹剝鎯斿Ο缁樻澑闂備胶纭堕崜婵嬫偡瑜嶉悾鐑藉传閸曘劍鏂€闂佹寧绋戠€氼剚绂嶆總鍛婄厱濠电姴鍟版晶鐢告煙椤斻劌娴傞弫鍥煟濡灝鐨虹紒娑樼箲娣囧﹪濡惰箛鏇炲煂闂佸摜鍣ラ崹鍫曞箖閿熺姴唯闁冲搫鍊婚崢顏堟⒑閸撴彃浜濈紒璇插暣瀹曟娊骞庨懞銉у幐闂侀€炲苯澧紒鍌涘笧閳ь剨缍嗘禍鐐侯敊婵犲洦鈷戦悷娆忓閸旇埖淇婇銏狀伀濠㈣娲熷畷鐑筋敇閻旈攱鐎鹃梻濠庡亜濞诧箓骞栭埡鍛惞婵°倐鍋撻柍瑙勫灴閹晠骞撻幒鎾搭啀婵＄偑鍊愰弲婵嬪礂濮椻偓楠炲啫螖閸涱喗娅滈柟鐓庣摠缁诲嫰寮弽顓熲拺闁告繂瀚€氫即鏌ｅΔ鈧Λ婵嬪灳閺冨牆绀冩い鏂挎瑜旈弻娑㈠焺閸愵亝鍣ч梺鍐插槻閻楁挸顫忛搹鍦煓婵炲棙鍎抽崜杈╃磽娴ｅ壊鍎愰柟姝屽吹缁晠鎮㈤悡搴″祮闂佺粯妫佸▍锝夋儊閸績鏀芥い鏃€鏋绘笟娑㈡煕濮椻偓缁犳牕鐣烽姀銈呯缂備焦菤閹锋椽鏌ｆ惔鈩冭础濠殿喚鏁绘俊鎾礃椤忓棛锛滈梺閫炲苯澧紒妤冨枛閸┾偓妞ゆ巻鍋撴い鏇秮楠炲酣鎳為妷銉ょ盎闂備焦鍎崇换鎰耿闁秵鏅繝濠傜墛閳锋垹绱撴担鐧镐緵闁绘帒澧介埀顒冾潐濞叉粓寮繝姘畺闁诡垼鐏愬ú顏嶆晜闁告侗鍨伴獮鎰版⒑鐠囪尙绠抽柛瀣⊕閺呭爼鎸婃竟婵囨そ楠炴﹢顢欓悾灞藉箞闂備礁鐤囧銊х矆娓氣偓椤㈡棃顢橀悩顐壕閻熸瑥瀚粈鍐煥閺囨ê鐏叉鐐插暙閳诲酣骞欓崘鈺傛珜闂備胶顭堥張顒傜矙閹烘鍎婇柡鍐ㄥ€荤壕浠嬫煕鐏炴崘澹橀柍褜鍓氶幃鍌氱暦閹扮増鍊婚柤鎭掑劚濞堟垿姊洪懖鈺婄劸闁诲繑宀稿畷锝堢疀濞戞瑢鎷洪梺鍓茬厛閸ｎ噣宕曢幇顓犵闁告侗鍨版牎婵烇絽娲ら敃顏呬繆閸洖宸濇い鏂垮悑椤忕姴鈹戦埄鍐炬當闁硅櫕锚椤繐煤椤忓嫬绐涙繝鐢靛Т閸燁偊藝閳哄懏鈷戦柛婵勫劚鏍￠悗鍏夊亾闁归棿绀佺粻鏍煕瑜庨〃鍛存倿閸偁浜滈柟鐑樺灥椤忣亪鏌嶉柨瀣伌闁哄瞼鍠撶划娆撳箰鎼淬垹闂紓鍌欒兌婵敻骞戦崶顒€钃熼柣鏃傚帶缁€鍐煠绾板崬鍔憸蹇涘焵椤掑喚娼愭繛鍙夌矋閺呰泛螖閸愨晛搴婂┑鐘绘涧椤戝懘鎮欐繝鍥ㄧ厪濠电偛鐏濋悘顏堟倵濮橆兙鍋㈡慨濠勭帛閹峰懘宕ㄦ繝鍌涙畼缂傚倷娴囬褔宕愭繝姘劦妞ゆ帊绀侀崵顒勬煕閿濆繒绉鐐插暣閹瑩宕归銏紡闂備線娼ц噹闁告粌鍟伴梻顖炴⒑鐠囨煡顎楃紒鐘茬Ч瀹曟洘娼忛埞鎯т壕婵鍘ч弸銈囩磼椤曞棛绉€殿噮鍣ｅ畷濂告偄閸濆嫬绠哄┑鐘垫暩閸嬬偤宕归棃娑氭殾妞ゆ帒瀚崙鐘崇箾閹存瑥鐏柣鎾冲暣閹綊宕堕妸褍寮ㄩ梺鍛婄懃鐎氼參銆冮妷鈺傚€烽柣銈嗩問娴滎亪骞冩ィ鍐╁€婚柦妯侯槺閸婄偤姊洪悡搴㈠暈闁哄拋鍋婇幃娆撴倻濡攱瀚介梻浣侯焾閺堫剟鎮疯缁綁寮埀顒傛崲濞戞瑦濯撮柛鎰级椤ユ粍绻涢崪鍐М婵﹦绮幏鍛瑹椤栨粌濮奸梻浣告惈閻楁粓宕滈悢鐓庣疇婵犻潧娲㈤崑鍛存煕閹邦喖浜鹃柡鍜佷邯閹嘲顭ㄩ崘顏嗩唺濠?---
type TodoColor = "red" | "orange" | "blue" | "green";
type Todo = { id: string; user_id: string; day: string; text: string; completed: boolean; inserted_at: string; position: number; color?: TodoColor | null; is_auto_scheduled?: boolean | null; linked_board_item_id?: string | null; };
type Countdown = { id: string; user_id: string; title: string; target_date: string; inserted_at: string; position: number; };
type Memo = { id: string; user_id: string; content: string; inserted_at: string; position: number; };
type BoardColumn = { id: string; user_id: string; title: string; position: number; created_at: string; };
type BoardItem = { id: string; user_id: string; column_id: string; content: string; completed: boolean; position: number; created_at: string; };
type EditTarget = { id: string, type: 'TODO' | 'COUNTDOWN' | 'MEMO' | 'COL' | 'ITEM' };
type ToastState = { tone: "success" | "error"; message: string } | null;
type MemoToolbarState = { visible: boolean; top: number; left: number };

const SCHEDULED_COURSE_RECORD_FILTER = "is_auto_scheduled.eq.true,linked_board_item_id.not.is.null";

function isScheduledCourseRecord(record: { is_auto_scheduled?: boolean | null; linked_board_item_id?: string | null }) {
  return Boolean(record.is_auto_scheduled || record.linked_board_item_id);
}

const MEMO_TOOLBAR_BUTTONS = [
  { key: "bold", label: "加粗", command: "bold" },
  { key: "italic", label: "倾斜", command: "italic" },
  { key: "underline", label: "下划线", command: "underline" },
  { key: "heading", label: "小标题", command: "formatBlock", value: "h3" },
  { key: "list", label: "列表", command: "insertUnorderedList" },
] as const;

const DEFAULT_TODO_COLOR: TodoColor = "blue";
const TODO_COLOR_OPTIONS: Array<{ value: TodoColor; label: string; description: string }> = [
  { value: "red", label: "红色", description: "高优先级" },
  { value: "orange", label: "橙色", description: "重要" },
  { value: "blue", label: "蓝色", description: "常规" },
  { value: "green", label: "绿色", description: "轻量" },
];
const TODO_COLOR_STYLES: Record<
  TodoColor,
  {
    dot: string;
    picker: string;
    pickerActive: string;
    calendar: string;
    calendarDone: string;
  }
> = {
  red: {
    dot: "bg-rose-500",
    picker: "border-rose-200 bg-white text-rose-600 hover:bg-rose-50",
    pickerActive: "border-rose-500 bg-rose-50 text-rose-700 shadow-sm",
    calendar: "border border-rose-200 bg-rose-50 text-rose-700",
    calendarDone: "border border-rose-100 bg-rose-50/60 text-rose-300 line-through",
  },
  orange: {
    dot: "bg-amber-500",
    picker: "border-amber-200 bg-white text-amber-700 hover:bg-amber-50",
    pickerActive: "border-amber-500 bg-amber-50 text-amber-800 shadow-sm",
    calendar: "border border-amber-200 bg-amber-50 text-amber-700",
    calendarDone: "border border-amber-100 bg-amber-50/60 text-amber-300 line-through",
  },
  blue: {
    dot: "bg-blue-500",
    picker: "border-blue-200 bg-white text-blue-600 hover:bg-blue-50",
    pickerActive: "border-blue-500 bg-blue-50 text-blue-700 shadow-sm",
    calendar: "border border-blue-200 bg-[#F0F5FF] text-[#638DFE]",
    calendarDone: "border border-blue-100 bg-blue-50/60 text-blue-300 line-through",
  },
  green: {
    dot: "bg-emerald-500",
    picker: "border-emerald-200 bg-white text-emerald-600 hover:bg-emerald-50",
    pickerActive: "border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm",
    calendar: "border border-emerald-200 bg-emerald-50 text-emerald-700",
    calendarDone: "border border-emerald-100 bg-emerald-50/60 text-emerald-300 line-through",
  },
};

function getTodoColor(color?: TodoColor | null) {
  return color && color in TODO_COLOR_STYLES ? color : DEFAULT_TODO_COLOR;
}

function escapeMemoHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function memoLooksLikeHtml(content: string) {
  return /<\/?[a-z][\s\S]*>/i.test(content);
}

function convertPlainTextToMemoHtml(content: string) {
  const normalized = content.replace(/\r\n/g, "\n").trim();
  if (!normalized) return "";

  return normalized
    .split(/\n{2,}/)
    .map((paragraph) => {
      const lines = paragraph
        .split("\n")
        .map((line) => escapeMemoHtml(line))
        .join("<br>");
      return `<p>${lines || "<br>"}</p>`;
    })
    .join("");
}

function getMemoTextContent(content: string) {
  const normalized = content.replace(/\r\n/g, "\n").trim();
  if (!normalized) return "";
  if (!memoLooksLikeHtml(normalized)) return normalized;

  if (typeof window === "undefined") {
    return normalized
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|h3|h4|li|blockquote)>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${normalized}</div>`, "text/html");
  return doc.body.textContent?.replace(/\n{3,}/g, "\n\n").trim() ?? "";
}

function isMemoDocumentEmpty(content: string) {
  return getMemoTextContent(content).trim().length === 0;
}

function normalizeMemoHtml(content: string) {
  const normalized = content.replace(/\r\n/g, "\n").trim();
  if (!normalized) return "";

  const baseHtml = memoLooksLikeHtml(normalized) ? normalized : convertPlainTextToMemoHtml(normalized);
  if (typeof window === "undefined") {
    return isMemoDocumentEmpty(baseHtml) ? "" : baseHtml;
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${baseHtml}</div>`, "text/html");
  const root = doc.body.firstElementChild;
  if (!root) return "";

  const serializeChildren = (node: Node): string => Array.from(node.childNodes).map(serializeNode).join("");

  const serializeNode = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeMemoHtml(node.textContent || "");
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      return "";
    }

    const element = node as HTMLElement;
    const tagName = element.tagName.toUpperCase();

    if (tagName === "BR") {
      return "<br>";
    }

    if (tagName === "DIV") {
      const inner = serializeChildren(element).trim();
      return inner ? `<p>${inner}</p>` : "";
    }

    if (tagName === "B" || tagName === "STRONG") {
      const inner = serializeChildren(element);
      return inner ? `<strong>${inner}</strong>` : "";
    }

    if (tagName === "I" || tagName === "EM") {
      const inner = serializeChildren(element);
      return inner ? `<em>${inner}</em>` : "";
    }

    if (tagName === "U") {
      const inner = serializeChildren(element);
      return inner ? `<u>${inner}</u>` : "";
    }

    if (tagName === "P" || tagName === "H3" || tagName === "H4" || tagName === "BLOCKQUOTE") {
      const inner = serializeChildren(element).trim();
      if (!inner) return "";
      const safeTag = tagName.toLowerCase();
      return `<${safeTag}>${inner}</${safeTag}>`;
    }

    if (tagName === "UL" || tagName === "OL") {
      const items = Array.from(element.children)
        .filter((child) => child.tagName.toUpperCase() === "LI")
        .map((child) => serializeNode(child))
        .join("");
      if (!items) return "";
      const safeTag = tagName.toLowerCase();
      return `<${safeTag}>${items}</${safeTag}>`;
    }

    if (tagName === "LI") {
      const inner = serializeChildren(element).trim();
      return `<li>${inner || "<br>"}</li>`;
    }

    return serializeChildren(element);
  };

  const cleaned = serializeChildren(root)
    .replace(/(?:<p><\/p>)+/g, "")
    .replace(/(?:<p><br><\/p>){3,}/g, "<p><br></p><p><br></p>")
    .trim();

  return isMemoDocumentEmpty(cleaned) ? "" : cleaned;
}

function composeMemoDocument(memos: Memo[]) {
  return memos
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((memo) => normalizeMemoHtml(memo.content))
    .filter((content) => content.length > 0)
    .join("<p><br></p>");
}

export default function Page() {
  // --- Auth State ---
  const [session, setSession] = useState<any>(null);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // --- Data State ---
  const [todos, setTodos] = useState<Todo[]>([]);
  const [currentMonthAutoTodos, setCurrentMonthAutoTodos] = useState<Todo[]>([]);
  const [countdowns, setCountdowns] = useState<Countdown[]>([]);
  const [memos, setMemos] = useState<Memo[]>([]);
  const [boardColumns, setBoardColumns] = useState<BoardColumn[]>([]);
  const [boardItems, setBoardItems] = useState<BoardItem[]>([]);
    
  // --- UI State ---
  const [today, setToday] = useState<Date | null>(null);
  const [monthCursor, setMonthCursor] = useState<Date | null>(null);
  const [selectedDay, setSelectedDay] = useState("");
  const [newTodoText, setNewTodoText] = useState("");
  const [newTodoColor, setNewTodoColor] = useState<TodoColor>(DEFAULT_TODO_COLOR);
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [editText, setEditText] = useState("");
  const [newCountdownTitle, setNewCountdownTitle] = useState("");
  const [newCountdownDate, setNewCountdownDate] = useState("");
  const [memoDraft, setMemoDraft] = useState("");
  const [memoSaveState, setMemoSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [memoToolbar, setMemoToolbar] = useState<MemoToolbarState>({ visible: false, top: 12, left: 24 });
  const [newColumnTitle, setNewColumnTitle] = useState("");
  const [newItemText, setNewItemText] = useState<{ [key: string]: string }>({});    
    
  // --- Refs ---
  const todayCellRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const memoEditorRef = useRef<HTMLDivElement | null>(null);
  const memoEditorShellRef = useRef<HTMLDivElement | null>(null);
  const memoToolbarRef = useRef<HTMLDivElement | null>(null);
  const lastTodayKeyRef = useRef("");
    
  // --- Loading States ---
  const [isRecognizing, setIsRecognizing] = useState<{ [key: string]: boolean }>({});
  const [activeUploadColId, setActiveUploadColId] = useState<string | null>(null);
  const [isBrowserReady, setIsBrowserReady] = useState(false);
  const [isAutoScheduling, setIsAutoScheduling] = useState(false);
  const [isClearingAutoSchedule, setIsClearingAutoSchedule] = useState(false);
  const [scheduleRefreshToken, setScheduleRefreshToken] = useState(0);
  const [toast, setToast] = useState<ToastState>(null);

  useEffect(() => setIsBrowserReady(true), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const nextMemoDraft = composeMemoDocument(memos);

    setMemoDraft((current) => (current === nextMemoDraft ? current : nextMemoDraft));

    if (!memoEditorRef.current) return;

    const currentEditorHtml = normalizeMemoHtml(memoEditorRef.current.innerHTML);
    if (currentEditorHtml !== nextMemoDraft) {
      memoEditorRef.current.innerHTML = nextMemoDraft;
    }
  }, [memos]);

  useEffect(() => {
    if (!session?.user?.id) return;

    const currentMemoDocument = composeMemoDocument(memos);

    if (normalizeMemoHtml(memoDraft) === currentMemoDocument) {
      if (memoSaveState === "saving") setMemoSaveState("saved");
      return;
    }

    const timer = setTimeout(() => {
      saveMemoDocument(memoDraft).catch((error) => {
        const message =
          error && typeof error === "object" && "message" in error && typeof error.message === "string"
            ? error.message
            : "备忘录保存失败，请稍后重试。";
        showToast(message, "error");
      });
    }, 700);

    return () => clearTimeout(timer);
  }, [memoDraft, memos, session?.user?.id]);

  useEffect(() => {
    if (!isBrowserReady) return;

    const closeMemoToolbar = () => {
      setMemoToolbar((current) => (current.visible ? { ...current, visible: false } : current));
    };

    const handlePointerDown = (event: MouseEvent) => {
      if (memoEditorShellRef.current?.contains(event.target as Node)) return;
      closeMemoToolbar();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMemoToolbar();
    };

    window.addEventListener("resize", closeMemoToolbar);
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("resize", closeMemoToolbar);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isBrowserReady]);

  // --- 1. AI 闂傚倸鍊搁崐鎼佸磹閹间礁纾归柟闂寸绾惧綊鏌熼梻瀵割槮缁炬儳缍婇弻鐔兼⒒鐎靛壊妲紒鐐劤缂嶅﹪寮婚悢鍏尖拻閻庨潧澹婂Σ顔剧磼閻愵剙鍔ょ紓宥咃躬瀵鎮㈤崗灏栨嫽闁诲酣娼ф竟濠偽ｉ鍓х＜闁绘劦鍓欓崝銈囩磽瀹ュ拑韬€殿喖顭烽幃銏ゅ礂鐏忔牗瀚介梺璇查叄濞佳勭珶婵犲伣锝夘敊閸撗咃紲闂佺粯鍔﹂崜娆撳礉閵堝洨纾界€广儱鎷戦煬顒傗偓娈垮枛椤兘骞冮姀銈呯閻忓繑鐗楃€氫粙姊虹拠鏌ュ弰婵炰匠鍕彾濠电姴浼ｉ敐澶樻晩闁告挆鍜冪床闂備胶绮崝锕傚礈濞嗘挸绀夐柕鍫濇川绾剧晫鈧箍鍎遍幏鎴︾叕椤掑倵鍋撳▓鍨灈妞ゎ厾鍏樺顐﹀箛椤撶偟绐炴繝鐢靛Т鐎氱兘宕ラ崨瀛樷拻濞达絿鎳撻婊呯磼鐠囨彃鈧潡鐛径濞炬闁靛繒濮烽鎺旂磽閸屾瑧鍔嶆い顓炴喘瀹曘垽鏌嗗鍡忔嫼闂傚倸鐗婄粙鎾存櫠閺囥垺鐓欓柛鎰叀閸欏嫭銇勯姀鈩冾棃妞ゃ垺锕㈡慨鈧柨娑樺楠炴劙姊虹拠鑼闁稿绋掗弲鍫曟寠婢规繆娅ｉ埀顒佺⊕鑿уù婊勭矒閺屾洝绠涙繝鍌氣拤缂備讲鍋撻悗锝庡枟閻撴稑霉閿濆洦鍤€濠殿喖绉堕埀顒冾潐濞叉牕鐣烽鍕厺閹肩补妾ч弸搴ㄦ煙鐎电袥闁轰礁绉瑰濠氬磼濮橆兘鍋撻幖浣哥９濡炲瀛╅鑺ユ叏濡寧纭鹃柣鎺戠仛閵囧嫰骞掗幋婵冨亾閸涘﹦顩锋繝濠傜墛閻撶姵绻涢懠棰濆殭闁诲骏绻濋弻锟犲川椤撶姴鐓熼悗瑙勬礃缁繘藝鐎靛摜妫柟顖嗕礁浠梺鍝勭焿缁插€熺亽闂佸湱顭堝ù鐤亹瑜旈弻锝堢疀閹惧顩伴梺鍛婄懃閸熸潙顕ｆ繝姘櫜濠㈣泛顑嗗▍婊勭節閵忥絾纭炬い鎴濇瀵娊鎮╅悽鐢碉紳婵炶揪缍€婵倝顢旈悩缁樼厸闁告粈绀佹禍鐐烘煕閹烘挸绗掗柍璇叉唉缁犳稒绻濋崘顏佸亾婵犳碍鈷戠紓浣姑慨锕傛煕閹惧銆掔紒顔芥閺屽棗顓奸崱蹇斿闂備胶顭堥張顒勬偡閵娾晛绀傜€光偓閸曨剛鍘遍柣搴祷閸斿本鎱ㄩ崒婧惧亾鐟欏嫭绀冩繛鑼枛瀵宕卞Δ濠傛倯闂佸憡渚楅崹閬嶆倿妤ｅ啯鈷戦柤濮愬€曟牎婵炲瓨绮堢划娆忕暦濠靛﹦鐤€闁哄啠鍋撻柛娆忕箻閺岀喖骞嗛弶鍟冩捇鏌ｉ幘宕囩妞ゎ叀娉曢幑鍕倻濮楀棙锛佹繝鐢靛仜閹冲骸螞濠靛钃熺€广儱顦伴悡銉╂倵閿濆簼绨介柣鐔村姂濮婂宕惰濡偓闂佸搫琚崝宀勫煘閹达箑骞㈡俊顖滎儠閸嬫劙姊绘担铏瑰笡閻㈩垳鍋ゅ畷鎴﹀箻鐠囧弬锕傛煕閺囥劌鐏犻崬顖炴⒑闂堟冻绱￠柛婊€绀侀弲顏堟⒒閸屾瑧顦﹂柟纰卞亰瀵敻顢楅崒婊呯厯闂佽宕橀褔鎮為崹顐犱簻闁圭儤鍩婇崝鐔衡偓鍏夊亾婵炴垯鍨洪悡娑㈡煕濞戝崬鏋ょ紒鐘愁焽缁辨帡顢氶崱娆懶滈悗娈垮櫘閸ｏ絽鐣烽幒鎳虫棃鍩€椤掍胶顩插Δ锝呭暞閸嬧剝绻涢崱妤冪妞ゅ浚浜炵槐鎺楀焵椤掑嫬绀冮柍鍝勫暟椤旀洟姊洪崨濠勬噧妞ゃ儯鍨介、鏃堝醇濮橈絽浜鹃柨鏇炲€搁悙濠冦亜韫囨挻顥犻柡澶岊焾閳规垿鎮欓弶鎴犱桓濡炪値鍘煎ú顓炵暦閵忋倕绠瑰ù锝呭帨閹锋椽姊洪崨濠勨槈闁挎洏鍊栭幈銊╂晝閳ь剟婀佸┑鐘诧工閹冲孩绂掓潏鈹惧亾鐟欏嫭绀冪紒璇插楠炴垿宕熼鐔蜂粧闂佹枼鏅涢崯顖炲级閹间焦鈷掑ù锝堟鐢盯鏌ㄩ弴妤佹珚鐎规洑鍗冲浠嬵敇閻斿皝鍋撻崼鏇熲拺妞ゆ巻鍋撶紒澶屾暬閹繝寮撮姀锛勫帗闂佸憡绻傜€氼剟鍩€椤掑倻甯涢柡鍛埣閹晫鍠婂Ο杞板闁荤喐鐟ョ€氼厾绮堥崘顏嗙＜閻犲洩灏欐晶鏇熴亜閺囶亞绉鐐达耿椤㈡瑩鎸婃径澶嬬潖闂傚倷鑳堕…鍫㈡崲閹版澘绠烘繝濠傜墛閸嬧剝绻濋棃娑卞剱闁抽攱鍨块弻銈嗘叏閹邦兘鍋撻弴銏犲嚑闁硅揪闄勯悡鐔兼煟閺冣偓濞兼瑩宕濋妶澶嬬厓鐟滄粓宕滃璺虹鐟滅増甯掔粣妤佹叏濡搫鑸归柛銊︾箘缁辨挻鎷呮銊︾矒瀹曟垿宕ㄧ€涙鍘遍梺纭呭焽閸斿秴鈻嶉崶顒佺厱婵炲棗绻戦ˉ婊堟煃鐟欏嫬鐏撮柟顔规櫇缁辨帒螣婵犳碍鏆樺┑鐘殿暯濡插懘宕戦崨顖涘床闁割偁鍎埀顑跨窔楠炴ê顭块崟顒侇棃闁糕斁鍋撳銈嗗笒鐎氀囧焵椤掑﹦鐣甸柟铏殜椤㈡盯鏁愰崱鈹惧亾閸ヮ剚鈷掑ù锝呮啞閹茬鈹戦鐐毈闁诡啫鍥ㄥ亹閻犲洤寮跺Σ顒勬⒑缂佹ê濮囬柟纰卞亞缁鏁愭径瀣弳闂佸搫娲﹂〃鍛妤ｅ啯鈷戦悹鍥皺缁犳彃鈹戦悙璇ц含鐎殿喖顭锋俊鍫曞炊瑜庨悗鎶芥⒑閸涘娈橀柛瀣洴閿濈偤顢曢敂瑙ｆ嫼缂傚倷鐒﹁摫閻忓繋鍗抽弻鐔兼偡閻楀牊鎮欏銈庡亜缁绘劗鍙呭銈呯箰鐎氼亞妲愰崼鏇熲拺闁告稑锕ユ径鍕煕閹炬潙鍝烘鐐茬箲濞煎繘鍩￠崘顏庣闯濠电偠鎻徊鑺ョ珶婵犲洤纾块柟鎵閻撴瑩鏌ｉ悢鍝勵暭闁哥姵顭囬埀顒冾潐濞叉ê顪冩禒瀣槬闁逞屽墯閵囧嫰骞掑澶嬵€栨繛瀛樼矋缁捇寮婚悢鍏煎€绘俊顖濇閸樻劙姊洪崨濠冣拻闁哥姵鎸惧Σ鎰板箳閹惧磭绐為梺褰掑亰閸樹粙鏌ㄩ銏♀拻闁搞儜灞拘х紓浣虹帛缁诲啰鎹㈠┑瀣＜婵﹢妫跨槐鎴︽⒒娴ｈ銇熼柛妯兼櫕閺侇噣鏁撻悩鑼舵憰濠电偞鍨崹褰掓偂濮椻偓閺岀喖顢涢崱妤€鈧悂藟濮橆厾绡€缁炬澘顦辩壕鍧楁煕鐎ｎ偄鐏寸€规洘鍔欏鍊燁檨闁哥喎鎳庨埞鎴︽偐鐎圭姴顥濈紒鐐劤椤兘寮婚悢鐓庣畾鐟滄粓宕甸悢铏圭＜闁绘宕甸悾娲煙椤旂瓔鐒剧紒鐘崇洴瀵噣宕掑锝呭綘闂傚倷鑳堕…鍫ヮ敄閸℃稑绠查柛銉墰瀹撲線鏌涢妷锝呭濠殿垱鎸抽弻娑樷槈濮楀棛鍙曢梺鍛婄閻熲晛顫忕紒妯诲闁芥ê顦幆鐐寸節濞堝灝鏋熸繛鍏肩懅閸欏懘姊洪棃娑氬闁瑰弶锕㈤幃銏ゅ传閵壯呮闂備焦鎮堕崕婊堝窗閻楀牊绀嬮柡宀嬬稻閹棃顢涘鍛咃絾绻涚€涙鐭婇柣鏍с偢楠炲啴濮€閵堝懎鑰垮┑鐐村灦閻熴儲绂掗鐐粹拺闁诡垎鍛唺闂佺娅曢幑鍥箚閸愵喖绠ｉ柨鏃傛櫕閸橀亶姊洪崫鍕殭闁稿﹥鎮傚绋库槈閵忥紕鍘搁柣蹇曞仜婢т粙鍩ユ径鎰嚉闁挎繂顦伴悡鐔兼煙鐎甸晲绱虫い蹇撶墕濮规煡鏌涢鐘茬伄缁炬崘妫勯湁闁挎繂鐗婇鐘绘偨椤栨稓銆掔紒杈ㄥ笧閳ь剨缍嗛崑鍕箔閹烘挶浜滄い鎾跺仦缁岃法绱掗悩宕団槈闁宠棄顦灒缁炬媽椴歌倴闂備浇宕甸崰鎰垝瀹€鈧划鏃堟偡閹殿喗娈鹃梺鍛婄箓鐎氼噣寮抽崱娑欑厱闁哄洢鍔岄崢鎾煙闁垮銇濋柡宀嬬秮閹垽宕妷锕€娅戦梺璇插閸戝綊宕抽敐鍡曠箚闁割偅娲栫粻缁樸亜閺冨倹娅曢柛妯绘崌閹嘲顭ㄩ崟顓犵厜閻庤娲樼划宀勶綖濠靛牊宕夐柛婵嗗濞堛倕鈹戦悩缁樻锭闁稿﹤顭烽垾锕傚醇閵夈儳顦╅梺缁橆焽缁垶鎮″☉銏＄厱闁规壋鏅涙俊鍨熆瑜庨惄顖炲蓟閿濆绠婚悗娑欘焽椤︺劑姊洪棃娑欐悙閻庢矮鍗抽悰顕€宕堕鈧粈鍫澝归敐鍫濈ス闁瑰濮风壕钘壝归敐鍡楃祷濞存粓绠栧娲川婵犲倸袝闂佸摜濮甸〃濠囧箖閿熺姴绀冩い鏃囆掗幏娲⒑閸撹尙鍘涢柛锝庡櫍瀹曟洝绠涘☉娆戝幗闂婎偄娲ら敃銉モ枍婵犲洦鐓涢悘鐐垫櫕鍟稿銇卞倻绐旈柡灞剧洴楠炴鈧潧鎽滈悿鍕⒑閹稿海绠橀柛瀣仜椤曘儵宕熼鍌滎啎闂佸湱鍎ら幐濠氬Φ濠靛牃鍋撳▓鍨灆缂侇喗鐟╅崹楣冨冀椤撶偟鍔撮梺鍛婂姀閺傚倹绂掗姀锛勭瘈缁剧増锚婢ф煡鏌ｉ埄鍐╃閽樻繈鏌熼幆鏉啃撻柣鎾寸洴閺屾盯鍩勯崘鍓у姺闂佹椿鍘奸鍥╂閹烘梻纾兼俊顖氬悑閸掓稑螖閻橀潧浠滄い鎴濇嚇閸┿垺鎯旈妶鍥╂澑闂佸搫娲﹀銊ノ涢鐐粹拻闁稿本鐟ㄩ崗宀€绱掗鍛仸妤犵偞鍔栫换婵嗩潩椤撶偛澹嗘俊鐐€栭悧婊堝磻濞戞氨涓嶉柡宥冨妽閸欏繑淇婇悙棰濆殭濞存粓绠栧铏规嫚閳ヨ櫕鐏嶉梺鑽ゅ櫐缁犳捇寮澶婄疀妞ゆ垼濮ら弬鈧梻浣虹《閸撴繈鏁冮埡鍛埞闁告瑥顦辩弧鈧梺姹囧灲濞佳勭墡婵＄偑鍊栧褰掓偋閻樿尙鏆﹀ù鍏兼綑閸愨偓濡炪倖鎸鹃崑鐔兼晬濞嗘挻鈷戠紒澶婃鐎氬嘲鈻撻弮鍫熺參闁告劦浜滈弸鎴犵磼缂佹娲存鐐差儏閳诲氦绠涢弴姘亝闂傚倷鑳剁划顖炲箰婵犳碍鍎庢い鏍仜閽冪喐绻涢幋娆忕仼缂佺姵鐩弻宥嗘姜閹殿噮妲銈庡墮濡鍩為幋锕€鐏抽柛鎰皺妤犲洭姊洪崨濠冣拹婵炲弶绻堥幃姗€宕橀瑙ｆ嫼缂傚倷鐒﹂敃顐︽嚀閹稿海绠惧ù锝呭暱鐎氼噣銆呴柨瀣瘈濠电姴鍊搁銉ッ瑰鍕煉闁哄瞼鍠撻埀顒佺⊕椤洨绮婚妷锔跨箚妞ゆ牗顨呮禍楣冩⒑鐠囨彃顒㈡い鏃€鐗犲畷鎶筋敋閳ь剙鐣烽幋鐐电瘈闁稿本绮嶅▓楣冩⒑閸︻厼鍔嬫い銊ユ瀹曟劙鎮滈懞銉у幐婵犮垼娉涢鍛存倶閳哄倷绻嗙紓浣靛灩閺嬫盯鏌嶇憴鍕伌闁诡喒鏅犻、娆撴嚃閳衡偓缁辨ɑ绻濋悽闈涗粶妞わ缚鍗抽幆鍕敍濠靛浂妫ㄦ繝鐢靛仜椤曨參宕㈣閹椽濡搁埡浣猴紵闂佽宕樺畷鐢稿矗閹剧粯鐓曢柕澶涚到婵″潡鏌嶉娑欑闁哄苯绉归弻銊р偓锝庝簽閻熴劑姊婚崶褜妯€闁哄被鍔岄埞鎴﹀幢濡儤顏￠梻浣告憸閸犳捇宕戦妶澶婅摕闁绘梻鈷堥弫宥嗘叏濡搫鑸规い銈傚亾闂傚倷绶氬褍煤閵堝洠鍋撳顐㈠祮鐎殿噮鍋婂畷鎺戭煥閸曨偆褰撮梻浣藉亹閳峰牓宕楀☉姗嗘禆闁瑰墽绮埛鎺懨归敐鍥╂憘闁搞倕鍟撮弻娑㈡偆娴ｉ晲鍠婇悗瑙勬礃閿曘垹鐣峰鍡╂Щ閻庢鍠楁繛濠傤潖缂佹ɑ濯寸紒瀣儥濡矂姊虹粙娆惧剰闁硅櫕鍔欓獮鎴﹀閵堝懐顦板銈嗙墬缁嬫帒鈻嶉弽褉鏀介柣鎰綑閻忕喖鏌涢妸锔姐仢闁糕晜鐩獮瀣晜閻ｅ苯骞堟繝鐢靛仦閸ㄥ爼鏁冮锕€缁╅悹鍥ф▕閻斿棝鎮归崫鍕儓妞ゅ浚鍙冮弻锛勪沪閸撗勫垱婵犵鍓濋幃鍌涗繆閸洖宸濇い鎾跺О閸嬫牠姊虹拠鍙夊攭妞ゎ偄顦叅婵☆垰鍚嬮弳婊堟煃閳轰礁鏆曠紒璇叉閺岀喖姊荤€靛壊妲梺缁樻尰閻╊垶寮诲☉姘勃闁告挆鍛帎闁诲孩顔栭崰妤佺箾婵犲偆娼栫紓浣股戞刊鎾煣韫囨洘鍤€缂佹绻濆娲传閸曨噮娼堕梺鍛婃⒐閸ㄥ潡鎮伴鈧浠嬵敇瑜庨弲婵嬫⒑閹稿海绠撴繛灞傚€濋崺鍛鐎涙ǚ鎷婚梺绋挎湰閼归箖鍩€椤掑倸鍘撮柟顔惧仱閺佸倿鎮惧畝鈧鏇熺節閻㈤潧孝婵炲眰鍊楃槐鎺楀煛閸涱喒鎷哄銈嗗坊閸嬫挾绱掓径瀣唉鐎规洖缍婂畷鎺楁倷鐎电骞堥柣鐔哥矊闁帮綁濡撮崘顔煎窛閻庢稒锚閻濇棃姊虹紒妯荤叆闁告艾顑夐幃陇绠涘☉娆戝幈濡炪倖鍔х徊璺ㄧ不閺嶃劊浜滈柕澹啩妲愰梺鍝勬湰缁嬫垿鍩㈡惔銈囩杸闁哄洨濯崯瀣⒒娴ｅ憡鎯堥柣顒€銈稿畷浼村冀椤撶偠鎽曢梺鎼炲労閸撴岸寮插┑瀣厓鐟滄粓宕滈悢椋庢殾闁靛繈鍊曠粻缁樸亜閺冨倹娅曢柛姗€浜堕弻锝嗘償椤栨粎校闂佺顑呴幊搴ㄦ偩瀹勬壆鏆嗛柍褜鍓熼崺鈧い鎺嶇贰閸熷繘鏌涢悩鎰佹疁妤犵偞鍔欓幖褰掝敃閿濆懎浼庨梻渚€鈧偛鑻晶鎾煛瀹€瀣埌閾伙綁鎮归崶顏勭毢缂佷礁鍢查埞鎴︽倷閼碱剙顣堕梺绋匡攻缁诲倿锝炶箛鏇犵＜婵☆垵顕ч鎾寸箾閹炬潙鍤柛銊╀憾瀵偊顢涢悙绮规嫼闁荤喐鐟ョ€氼參濡甸悢璁跨懓顭ㄦ惔婵堢泿濡炪値鍋勭换鎴犵矉閹烘柡鍋撻敐搴濈敖妞わ附婢橀—鍐Χ閸℃瑥顫х紓浣割儐閸ㄥ墎绮嬪鍛傛棃鍩€椤掑嫬鐓橀柟杈鹃檮閸婄兘鏌涘▎蹇ｆ▓婵☆偓绻濆娲捶椤撗呭姼濡炪値鍘鹃崗姗€鐛崘顔芥櫢闁绘ê鍟挎禍婊堟⒑缁嬭法绠洪柛瀣姍瀹曘垺绂掔€ｎ偀鎷洪梺鍛婄箓鐎氼剟鍩€椤掆偓濠€閬嶅焵椤掑倻鎳楅柛銉戝懐鏆伴梻浣稿閸嬪棝宕伴崱妯碱洸婵犲﹤鐗婇悡銉︾節闂堟稒顥為柛锝囧厴閺屾稓鈧絻鍔岄悘鏌ユ煛瀹€瀣？濞寸媴绠撳畷婊嗩槼闁告帗鐩铏规嫚閳ヨ櫕鐏€闂佸搫鎳愭繛鈧柣娑卞櫍瀹曞爼濡搁敃鈧鎾绘⒑閸涘﹦绠撻悗姘煎墯椤ㄦ瑩姊?(Context) ---
  const aiContextData = useMemo(() => {
    const currentDateObj = selectedDay ? parseISO(selectedDay) : new Date();
    const currentRealTime = new Date(); 
    const currentHour = getHours(currentRealTime);
    
    let timePeriod = "daytime";
    if (currentHour >= 5 && currentHour < 11) timePeriod = "morning";
    else if (currentHour >= 11 && currentHour < 14) timePeriod = "noon";
    else if (currentHour >= 14 && currentHour < 18) timePeriod = "afternoon";
    else if (currentHour >= 18 && currentHour < 23) timePeriod = "evening";
    else timePeriod = "late night";

    const nowStr = `${format(currentDateObj, "yyyy-MM-dd EEEE", { locale: zhCN })} ${timePeriod}`;
    const nearestCountdown = countdowns.length > 0 ? countdowns[0] : null;
    const daysLeft = nearestCountdown ? differenceInDays(parseISO(nearestCountdown.target_date), new Date()) : "unknown";
    const todayTodos = todos.filter(t => t.day === selectedDay);
    
    const pastStart = subDays(currentDateObj, 3);
    const pastEnd = subDays(currentDateObj, 1);
    const pastHistory = todos
        .filter(t => {
            const tDate = parseISO(t.day);
            return isWithinInterval(tDate, { start: pastStart, end: pastEnd }) && t.completed;
        })
        .map(t => `${t.day}: ${t.text}`);

    const futureStart = addDays(currentDateObj, 1);
    const futureEnd = addDays(currentDateObj, 5);
    const futurePlans = todos
        .filter(t => {
            const tDate = parseISO(t.day);
            return isWithinInterval(tDate, { start: futureStart, end: futureEnd });
        })
        .map(t => `${t.day}: ${t.text}`);

    const boardSummary = boardColumns.map(col => {
        const items = boardItems.filter(i => i.column_id === col.id);
        const done = items.filter(i => i.completed).length;
        return `${col.title}(${done}/${items.length})`;
    });

    const memoSummary = memos
      .slice(0, 5)
      .map((m) => getMemoTextContent(m.content))
      .filter((content) => content.length > 0);

    return {
      nowStr, timePeriod, daysLeft,
      targetName: nearestCountdown?.title || "Exam",
      todayTotal: todayTodos.length,
      todayDone: todayTodos.filter(t => t.completed).length,
      todayTaskNames: todayTodos.map(t => `${t.text}(${t.completed ? "done" : "todo"})`),
      completedTaskNames: todayTodos.filter(t => t.completed).map(t => t.text),
      pendingTaskNames: todayTodos.filter(t => !t.completed).map(t => t.text),
      pastHistory: pastHistory.length > 0 ? pastHistory : ["none"],
      futurePlans: futurePlans.length > 0 ? futurePlans : ["none"],
      boardStatus: boardSummary.length > 0 ? boardSummary : ["none"],
      memoContent: memoSummary.length > 0 ? memoSummary : ["none"]
    };
  }, [countdowns, todos, selectedDay, boardColumns, boardItems, memos]);

  // --- 2. 闂傚倸鍊搁崐鎼佸磹閹间礁纾归柟闂寸绾惧綊鏌熼梻瀵割槮缁炬儳缍婇弻鐔兼⒒鐎靛壊妲紒鐐劤缂嶅﹪寮婚悢鍏尖拻閻庨潧澹婂Σ顔剧磼閻愵剙鍔ょ紓宥咃躬瀵鎮㈤崗灏栨嫽闁诲酣娼ф竟濠偽ｉ鍓х＜闁绘劦鍓欓崝銈囩磽瀹ュ拑韬€殿喖顭烽幃銏ゅ礂鐏忔牗瀚介梺璇查叄濞佳勭珶婵犲伣锝夘敊閸撗咃紲闂佺粯鍔﹂崜娆撳礉閵堝洨纾界€广儱鎷戦煬顒傗偓娈垮枛椤兘骞冮姀銈呯閻忓繑鐗楃€氫粙姊虹拠鏌ュ弰婵炰匠鍕彾濠电姴浼ｉ敐澶樻晩闁告挆鍜冪床闂備浇顕栭崹搴ㄥ礃閿濆棗鐦遍梻鍌欒兌椤㈠﹤鈻嶉弴銏犵闁搞儺鍓欓悘鎶芥煛閸愩劎澧曠紒鈧崘鈹夸簻闊洤娴烽ˇ锕€霉濠婂牏鐣洪柡灞诲妼閳规垿宕卞▎蹇撴瘓缂傚倷闄嶉崝宀勫Χ閹间礁钃熼柣鏂垮悑閸庡矂鏌涘┑鍕姢鐞氾箓姊绘担鍛婃儓闁活厼顦辩槐鐐寸瑹閳ь剟濡存担鍓叉建闁逞屽墴楠炲啫鈻庨幘宕囶啇濡炪倖鎸鹃崳銉ノ涜濮婂宕掑▎鎴犵崲濠电偘鍖犻崗鐐☉閳诲酣骞嬮悙瀛橆唶闂備礁婀遍崕銈夈€冮幇顔剧闁哄秲鍔庣弧鈧梻鍌氱墛娓氭宕曢幇鐗堢厸闁告侗鍠氶崣鈧梺鍝勬湰缁嬫垿鍩ユ径鎰闁绘劕妯婂缁樹繆閻愵亜鈧垿宕曢弻銉﹀殞濡わ絽鍟悡姗€鏌熺€电浠滅紒鐘靛█濮婅櫣绮欓崠鈩冩暰濡炪們鍔屽Λ婵嬬嵁閸儱惟闁冲搫鍊搁埀顒€顭烽弻锕€螣娓氼垱楔闂佹寧绋掔粙鎴﹀煘閹达附鍊烽柡澶嬪灩娴滃爼姊洪悷鎵紞闁稿鍊曢悾鐑藉醇閺囥劍鏅㈡繛杈剧秮閺呰尙绱撻幘鍓佺＝闁稿本鐟чˇ锔姐亜閹存繃顥犻柍褜鍓涢悷鎶藉炊閵娿儮鍋撻崹顐犱簻闁圭儤鍨甸顏堟煕婵犲倻浠涙い銊ｅ劦閹瑩鎳犻鑳闂備礁鎲″鍦枈瀹ュ桅闁告洦鍨遍弲婊堟偣閸ヮ亜鐨哄ù鐙€鍨崇槐鎾寸瑹閸パ勭亪闂佺粯顨呯换姗€宕洪埀顒併亜閹烘埊鍔熺紒澶屾暬閺屾稓鈧絺鏅濋崝宥囩磼閸屾氨孝妞ゎ厹鍔戝畷濂告偄閸濆嫬绠ラ梻鍌欑閹诧紕鎹㈤崒婧惧亾濮樼厧鏋﹂柛濠冩尦濮婄粯鎷呴崨濠傛殘闂佸搫琚崝搴ｅ垝閺冨牊鍋ㄧ紒瀣嚦閿曞倹鐓曢柡鍥ュ妼閻忕姵淇婇锝忚€块柡宀€鍠撶划娆撳锤濡ゅň鍋撳Δ浣典簻闁挎棁顫夊▍鍥╃磼鏉堛劍灏伴柟宄版嚇閹煎綊鎮烽幍顕呭仹缂傚倸鍊峰ù鍥敋瑜斿畷鎰板锤濡炲皷鍋撴担鍓叉僵閻犺桨缍嶉妸鈺傜厓闁告繂瀚埀顒€顭峰畷锝夊幢濞戞瑧鍘介柟鍏兼儗閸ㄥ磭绮旈悽鍛婄厱閻庯綆浜濋ˉ銏⑩偓瑙勬礃閻熲晠寮幘缁樺亹闁哄倶鍎茬€氬ジ姊婚崒娆戣窗闁稿妫濆畷鎴濃槈閵忊€虫濡炪倖鐗楃粙鎺戔枍閻樼偨浜滈柡宥冨妿閵嗘帞绱掗悩鑽ょ暫闁哄被鍊楅崰濠囧础閻愬樊娼婚梻浣告惈椤戝懘鏌婇敐澶婅摕闁挎繂顦伴弲鏌ユ煕閵夋垵鍟粻锝嗕繆閻愵亜鈧垿宕瑰ú顏呭剮妞ゆ牜鍋涚粻鏍ㄧ節婵犲倻澧曟鐐灪娣囧﹪顢涘鍛闂佺粯绻嶉崑鍕煘閹达附鍋愰柟棰佺閺呴亶姊洪崫銉バｆい銊ワ躬閸ㄩ箖鏁冮崒姘跺敹闂佺粯姊荤换婵堝垝閹惧墎纾藉ù锝呭閸庡繒绱掗妸鈺€鎲剧€殿喗鎮傚顒傛嫚閻愵剚顥堥柡浣瑰姍瀹曘劑顢橀悢鍓插敼闂傚倷鐒︽繛濠囧绩闁秴鍨傞柛褎顨呴拑鐔哥箾閹寸們姘跺绩娴犲鐓曢柍鈺佸枤濞堛垹霉閻撳骸鈧悂鈥旈崘顔嘉ч幖绮光偓鎻掝棜缂傚倷鑳舵慨鐢稿箲閸パ屽殨閻犲洦绁村Σ鍫熺箾閸℃ê濮囬柛鏂挎嚇濮婃椽妫冨☉姘辩杽闂佹悶鍔庨幊鎾活敋閿濆惟闁冲搫鍊甸幏娲煟閻樺弶绀岄柍褜鍓濆▍鏇㈡偟椤栨粎纾藉ù锝堟鐢稓绱掔拠鎻掆偓鍧椼€佸鑸垫櫜濠㈣泛锕﹂鎺戭渻閵堝棙顥嗘俊顐㈠缁傚秹鎮烽柇锔藉瘜闂侀潧鐗嗗Λ妤佹叏閿旂晫绡€闁冲灈鏅涙禍鎯р攽閻橆喖鐏辨い顐㈩槸鐓ら柣鏂款殠濞兼牠鏌ц箛鎾磋础闁活厽鐟╅幃褰掑箒閹烘垵顬嬪銈嗘煥濞层倝鈥旈崘顔嘉ч煫鍥ㄦ尵濡诧綁姊洪幖鐐插濞存粠鍓涢崚鎺斺偓锝庝憾閸氬鏌涢埄鍐ㄥ濞存粍绻堝娲川婵犲倸顫呴梺鍝勫€风欢姘剁嵁韫囨拋娲敂閸涱亝瀚藉┑鐐存尰閼规儳煤閵堝棛顩查柣鎰劋閻撴洟鎮楅敐搴′簽婵炲弶鎸抽弻鐔风暦閸パ勭亪濡炪們鍨虹粙鎴﹀煡婢跺ň鏋庨柟閭﹀枛婵炲洭姊绘担绛嬪殭婵炲鍏樺顐﹀传閵夛箑鍘归梺鍓插亝濞叉牜澹曟繝姘厵闁硅鍔曢悡鎰版煕閻樺弶顥㈤柡灞剧洴瀵挳濡搁妷銉骄婵＄偑鍊х拹鐔煎礉瀹€鍕厴闁硅揪闄勯崐鐑芥偣妤︽寧顏犳慨锝冨灲濮婃椽宕妷銉愶綁鏌ｅΔ鍐ㄢ枅妤犵偛鍟€靛ジ骞栭鐔告珦闂傚倷鐒﹂娆撳垂閻楀牏顩插Δ锝呭暞閻撱儲绻濋棃娑欘棦妞ゅ孩顨婇弻锛勨偓锝庡墮閺嬫盯鏌＄仦鍓с€掗柍褜鍓ㄧ紞鍡涘磻閸曨剚鍙忕€广儱顦伴悡娑氣偓鍏夊亾閻庯綆鍓涜ⅵ濠电姵顔栭崰鎺楀磻閹剧粯鈷戦悗鍦У椤ュ淇婇锝庢疁鐎殿喗鐓″畷锟犳倷閳哄倹鏉搁梻浣哄仺閸庨亶宕捄銊ф／鐟滄棃寮婚悢纰辨晩闁绘挸绨堕崑鎾诲箹娓氬﹦绋忛棅顐㈡处濞叉粎澹曢崗闂寸箚妞ゆ牗绻嶉崵娆愩亜鎼淬垺宕屾慨濠冩そ瀹曘劍绻濋崟銊︻潔闂備焦瀵уú蹇涘磿闂堟稓鏆﹂柡鍥ュ灩缁犲鏌涢幘鑼跺厡闁挎稒绻冪换娑欐綇閸撗冨煂婵犮垻鎳撻敃顏勭暦閺囩喐鍎熼柨婵嗘川閿涙粓姊烘總鍛婃珳缂佽尙绮粩鐔奉潨閳ь剟寮婚敐澶嬫櫜闁搞儜鍐ㄧ濠电姵顔栭崰鎺楀磻閹剧粯鈷戦柟绋挎捣閳藉鎮楀顒€妲婚棁澶愭煕閺囥劌鐏￠柣鎾跺枛楠炴牠骞栭鐐典化缂備礁顦遍弫濠氬蓟濞戞埃鍋撻敐搴濈盎妞ゅ浚浜炵槐鎺楀磼濮樻瘷銏ゆ懚閺嶎厽鐓冪憸婊堝礈閻旂厧鏄ラ柣鎰惈缁狅綁鏌ㄩ弮鍥棄闁逞屽墰閸忔﹢寮诲☉妯锋瀻闊浄绲鹃埢鎾斥攽閳藉棗浜剧紒缁樼箓椤繐煤椤忓嫭宓嶅銈嗘寙閸涱厼歇濠碉紕鍋戦崐銈夊储妤ｅ啫绀傛慨妞诲亾闁绘侗鍣ｅ畷姗€顢欓懞銉︻仧闂備胶绮敋闁哥喐瀵х粋宥咁煥閸啿鎷婚梺绋挎湰椤ㄥ懏绂嶆ィ鍐┾拺鐟滅増甯掓禍浼存煕閻樺啿鍝洪柟顔惧亾閵堬綁宕橀埞鐐濠电偞鎸婚崺鍐磻閹惧绠惧ù锝呭暱濞诧箓宕戠€ｎ喗鐓曢柍鈺佸暟閳藉鐥幆褏绉洪柡灞剧☉閳藉顫滈崼婵嗩潬婵＄偑鍊愰弲婊嗐亹閸愵厾浜欓梻浣瑰缁诲倿骞婃惔銊ユ辈闁绘劗鍎ら悡鍐⒑閸噮鍎忛柣蹇婃櫇缁辨帗娼忛妸锕€闉嶉梺鐟板槻閹虫﹢骞嗛崒鐐粹拹闁归偊鍠涚换鎴濃攽閻樺灚鏆╅柛瀣洴閹勭節閸嬭姤鐩畷姗€顢欓懝鐗堟啺闂備線娼ц墝闁哄懏鐩畷锟犳惞椤愮姳绨婚棅顐㈡处閹稿藟閻樼粯鐓涢柛鈩冪懃閳诲牊鎱ㄦ繝鍛仩闁逞屽墮濠€杈ㄥ垔椤撱垹鍚规繛鍡樻尰閳锋垿鎮介锝呮灓缂佸顭烽弻鐔哥瑹閸喖顫囬梺绯曟杹閸嬫挸顪冮妶鍡楃瑨閻庢凹鍙冮幃陇绠涘☉娆戝幈濡炪倖鍔х徊璺ㄧ不閺嶃劊浜滈柕澶涘閻绱掔紒妯兼创鐎规洜鍘ч埥澶娢熷畡棰佸闂佸搫娲犻幊鍥焵椤掍焦顥堢€规洘锕㈤、娆撳床婢诡垰娲﹂悡鏇㈡煃閳轰礁鏋ゆ繛鍫燂耿閺岋綁鎮㈤弶鎴濐潎濠殿喖锕ㄥ▍锝囧垝濞嗘挸绀岄柍銉ュ帠缁憋絾淇婇悙顏勨偓銈夊储妤ｅ啫绀傛俊顖欒閸ゆ洘銇勯幇鈺佺労闁告艾顑夐弻娑橆煥閳ь剟鎳楅崼鏇炵煑闁糕剝绋掗埛鎴︽煕閹炬潙绲诲ù婊呭仱閺屾盯鎮㈤柨瀣淮濡?AI Chat ---
  // --- Initialization ---
  useEffect(() => {
    const now = new Date();
    setToday(now);
    setMonthCursor(now);
    const todayKey = format(now, "yyyy-MM-dd");
    setSelectedDay(todayKey);
    lastTodayKeyRef.current = todayKey;
    setNewCountdownDate(format(addDays(now, 30), "yyyy-MM-dd"));
    const timer = setInterval(() => setToday(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!today) return;

    const todayKey = format(today, "yyyy-MM-dd");
    const previousTodayKey = lastTodayKeyRef.current;
    if (!previousTodayKey) {
      lastTodayKeyRef.current = todayKey;
      return;
    }

    if (todayKey === previousTodayKey) return;

    const shouldFollowToday = selectedDay === previousTodayKey;
    setSelectedDay((current) => (current === previousTodayKey ? todayKey : current));
    setMonthCursor((current) => {
      if (!current) return today;
      const currentMonthKey = format(current, "yyyy-MM");
      const previousMonthKey = previousTodayKey.slice(0, 7);
      return shouldFollowToday && currentMonthKey === previousMonthKey ? today : current;
    });
    lastTodayKeyRef.current = todayKey;
  }, [today, selectedDay]);

  const getHolidayLabel = (d: Date) => {
    const solar = Solar.fromDate(d);
    const lunar = Lunar.fromDate(d);
    const lunarFestivals = lunar.getFestivals();
    for (const f of lunarFestivals) { if (f) return f; }
    const solarFestivals = solar.getFestivals();
    for (const f of solarFestivals) { if (f) return f; }
    const jieqi = lunar.getJieQi(); if (jieqi) return jieqi; return null;
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user?.id || !monthCursor) return;
    const startObj = startOfWeek(startOfMonth(monthCursor), { weekStartsOn: 0 });
    const endObj = endOfWeek(endOfMonth(monthCursor), { weekStartsOn: 0 });
    const start = format(startObj, "yyyy-MM-dd");
    const end = format(endObj, "yyyy-MM-dd");
    const projectionMonthBase = today ?? new Date();
    const projectionMonthStart = format(startOfMonth(projectionMonthBase), "yyyy-MM-dd");
    const projectionMonthEnd = format(endOfMonth(projectionMonthBase), "yyyy-MM-dd");

    const run = async () => {
      const { data: t } = await supabase.from("todos").select("*").gte("day", start).lte("day", end).order('position'); if(t) setTodos(t as Todo[]);
      const { data: projectionTodos } = await supabase.from("todos").select("*").or(SCHEDULED_COURSE_RECORD_FILTER).gte("day", projectionMonthStart).lte("day", projectionMonthEnd).order('position'); if(projectionTodos) setCurrentMonthAutoTodos(projectionTodos as Todo[]);
      const { data: c } = await supabase.from("countdowns").select("*").order("position"); if(c) setCountdowns(c as Countdown[]);
      const { data: m } = await supabase.from("memos").select("*").order("position"); if(m) setMemos(m as Memo[]);
      const { data: bc } = await supabase.from("board_columns").select("*").order("position"); if(bc) setBoardColumns(bc as BoardColumn[]);
      const { data: bi } = await supabase.from("board_items").select("*").order("position"); if(bi) setBoardItems(bi as BoardItem[]);
      
      const todayStr = format(new Date(), 'yyyy-MM-dd');
      const lastLogin = localStorage.getItem('last_login_date');
      if (lastLogin !== todayStr) {
          localStorage.setItem('last_login_date', todayStr);
      }

    };
    run();
  }, [session?.user?.id, monthCursor, today, scheduleRefreshToken]);

  // --- Logic Helpers ---
  const calendarDays = useMemo(() => {
    if (!monthCursor) return [];
    const start = startOfWeek(startOfMonth(monthCursor), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(monthCursor), { weekStartsOn: 0 });
    const days: Date[] = [];
    for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
    return days;
  }, [monthCursor]);
  
  const todosByDay = useMemo(() => {
    const map = new Map<string, Todo[]>();
    todos.forEach(t => { const arr = map.get(t.day) ?? []; arr.push(t); map.set(t.day, arr); });
    for (const [day, list] of Array.from(map.entries())) {
        list.sort((a, b) => (a.completed !== b.completed) ? (a.completed ? 1 : -1) : a.position - b.position);
        map.set(day, list);
    }
    return map;
  }, [todos]);
  const currentDayTodos = useMemo(() => todosByDay.get(selectedDay) || [], [todosByDay, selectedDay]);
  const activeTodos = useMemo(() => currentDayTodos.filter(t => !t.completed), [currentDayTodos]);
  const completedTodos = useMemo(() => currentDayTodos.filter(t => t.completed), [currentDayTodos]);

  const groupedBoardItems = useMemo(() => {
    const map = new Map<string, BoardItem[]>();
    boardColumns.forEach(c => map.set(c.id, []));
    boardItems.forEach(item => { if (map.has(item.column_id)) map.get(item.column_id)?.push(item); });
    for (const [colId, list] of Array.from(map.entries())) {
        list.sort((a, b) => (a.completed !== b.completed) ? (a.completed ? 1 : -1) : a.position - b.position);
        map.set(colId, list);
    }
    return map;
  }, [boardColumns, boardItems]);

  const boardColumnStats = useMemo(() => {
    const map = new Map<string, { total: number; completed: number; pending: number }>();
    boardColumns.forEach((col) => map.set(col.id, { total: 0, completed: 0, pending: 0 }));
    boardItems.forEach((item) => {
      const current = map.get(item.column_id);
      if (!current) return;
      current.total += 1;
      if (item.completed) current.completed += 1;
      else current.pending += 1;
    });
    return map;
  }, [boardColumns, boardItems]);

  const showToast = (message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
  };

  const syncMemoDraftFromEditor = () => {
    if (!memoEditorRef.current) return;
    const normalized = normalizeMemoHtml(memoEditorRef.current.innerHTML);
    setMemoDraft(normalized);
    setMemoSaveState("idle");
  };

  const openMemoToolbarAtSelection = (clientX: number, clientY: number) => {
    const editor = memoEditorRef.current;
    const shell = memoEditorShellRef.current;
    const selection = window.getSelection();

    if (!editor || !shell || !selection || selection.rangeCount === 0 || selection.isCollapsed) {
      setMemoToolbar((current) => (current.visible ? { ...current, visible: false } : current));
      return false;
    }

    const range = selection.getRangeAt(0);
    const commonAncestor = range.commonAncestorContainer;
    const anchorNode = selection.anchorNode;
    const focusNode = selection.focusNode;

    if (
      !editor.contains(commonAncestor) ||
      !anchorNode ||
      !focusNode ||
      !editor.contains(anchorNode) ||
      !editor.contains(focusNode)
    ) {
      setMemoToolbar((current) => (current.visible ? { ...current, visible: false } : current));
      return false;
    }

    const shellRect = shell.getBoundingClientRect();
    const toolbarWidth = memoToolbarRef.current?.offsetWidth ?? 264;
    const left = Math.min(
      Math.max(clientX - shellRect.left - toolbarWidth / 2, 12),
      Math.max(shellRect.width - toolbarWidth - 12, 12)
    );
    const top = Math.min(
      Math.max(clientY - shellRect.top + 12, 12),
      Math.max(shellRect.height - 56, 12)
    );

    setMemoToolbar({ visible: true, top, left });
    return true;
  };

  const applyMemoFormat = (command: string, value?: string) => {
    if (!memoEditorRef.current) return;
    document.execCommand(command, false, value);
    syncMemoDraftFromEditor();
  };

  const clearMemoFormat = () => {
    if (!memoEditorRef.current) return;
    document.execCommand("removeFormat");
    document.execCommand("formatBlock", false, "p");
    syncMemoDraftFromEditor();
  };

  const applyUpdatedTodosToState = (updatedTodos: Todo[]) => {
    if (updatedTodos.length === 0) return;
    const updatedMap = new Map(updatedTodos.map((todo) => [todo.id, todo]));
    setTodos((prev) => prev.map((todo) => updatedMap.get(todo.id) ?? todo));
  };

  const applyUpdatedBoardItemToState = (updatedItem: BoardItem | null) => {
    if (!updatedItem) return;
    setBoardItems((prev) => prev.map((item) => (item.id === updatedItem.id ? updatedItem : item)));
  };

  const syncCompletionAcrossLinkedRecords = async ({
    linkedBoardItemId,
    completed,
    day,
  }: {
    linkedBoardItemId?: string | null;
    completed: boolean;
    day?: string | null;
  }) => {
    if (!session?.user?.id || !linkedBoardItemId) return;

    const userId = session.user.id;

    const boardItemUpdate = supabase
      .from("board_items")
      .update({ completed })
      .eq("id", linkedBoardItemId)
      .select("*")
      .single();

    let todoUpdateQuery = supabase
      .from("todos")
      .update({ completed })
      .eq("user_id", userId)
      .eq("linked_board_item_id", linkedBoardItemId);

    if (day) {
      todoUpdateQuery = todoUpdateQuery.eq("day", day);
    }

    const todoUpdate = todoUpdateQuery.select("*");

    let scheduleQuery = supabase
      .from("daily_schedule_items")
      .select("id, schedule_date")
      .eq("user_id", userId)
      .eq("linked_board_item_id", linkedBoardItemId);

    if (day) {
      scheduleQuery = scheduleQuery.eq("schedule_date", day);
    }

    const [
      { data: updatedBoardItem, error: boardItemError },
      { data: updatedTodos, error: todoUpdateError },
      { data: linkedScheduleItems, error: scheduleQueryError },
    ] =
      await Promise.all([boardItemUpdate, todoUpdate, scheduleQuery]);

    if (boardItemError) throw boardItemError;
    if (todoUpdateError) throw todoUpdateError;
    if (scheduleQueryError) throw scheduleQueryError;

    applyUpdatedBoardItemToState((updatedBoardItem as BoardItem | null) ?? null);
    applyUpdatedTodosToState((updatedTodos as Todo[] | null) ?? []);

    const datedScheduleItems =
      ((linkedScheduleItems as Array<{ id: string; schedule_date: string | null }> | null) ?? []).filter(
        (item) => item.schedule_date
      );

    if (datedScheduleItems.length === 0) return;

    if (completed) {
      const { error } = await supabase.from("daily_schedule_checks").upsert(
        datedScheduleItems.map((item) => ({
          user_id: userId,
          item_id: item.id,
          check_date: item.schedule_date as string,
          completed: true,
        })),
        { onConflict: "user_id,item_id,check_date" }
      );
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("daily_schedule_checks")
        .delete()
        .eq("user_id", userId)
        .in(
          "item_id",
          datedScheduleItems.map((item) => item.id)
        );
      if (error) throw error;
    }

    setScheduleRefreshToken((value) => value + 1);
  };

  const handleScheduleItemCompletionChange = async ({
    scheduleItemId,
    linkedBoardItemId,
    date,
    completed,
  }: {
    scheduleItemId: string;
    linkedBoardItemId: string | null;
    date: string;
    completed: boolean;
  }) => {
    if (!session?.user?.id) return;

    if (linkedBoardItemId) {
      await syncCompletionAcrossLinkedRecords({
        linkedBoardItemId,
        completed,
        day: date,
      });
      return;
    }

    if (completed) {
      const { error } = await supabase.from("daily_schedule_checks").upsert(
        {
          user_id: session.user.id,
          item_id: scheduleItemId,
          check_date: date,
          completed: true,
        },
        { onConflict: "user_id,item_id,check_date" }
      );
      if (error) throw error;
      return;
    }

    const { error } = await supabase
      .from("daily_schedule_checks")
      .delete()
      .eq("user_id", session.user.id)
      .eq("item_id", scheduleItemId)
      .eq("check_date", date);
    if (error) throw error;
  };

  const getRemainingStudyDays = () => {
    const todayDate = today ?? new Date();
    const monthEnd = endOfMonth(todayDate);
    const days: string[] = [];
    for (
      let cursor = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());
      cursor <= monthEnd;
      cursor = addDays(cursor, 1)
    ) {
      if (cursor.getDay() !== 0) {
        days.push(format(cursor, "yyyy-MM-dd"));
      }
    }
    return days;
  };

  const getFutureStudyDays = (count: number) => {
    if (count <= 0) return [];

    const todayDate = today ?? new Date();
    const days: string[] = [];
    let cursor = addDays(new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate()), 1);

    while (days.length < count) {
      if (cursor.getDay() !== 0) {
        days.push(format(cursor, "yyyy-MM-dd"));
      }
      cursor = addDays(cursor, 1);
    }

    return days;
  };

  const buildRoundRobinAssignments = (days: string[], excludedBoardItemIds?: Set<string>) => {
    const excludedIds = excludedBoardItemIds ?? new Set<string>();
    const queues = boardColumns
      .map((column) => ({
        column,
        items: boardItems
          .filter((item) => item.column_id === column.id && !item.completed && !excludedIds.has(item.id))
          .sort((a, b) => a.position - b.position),
      }))
      .filter((queue) => queue.items.length > 0);

    const assignments: Array<{ day: string; course: BoardItem; column: BoardColumn }> = [];
    let pointer = 0;

    for (const day of days) {
      const activeQueues = queues.filter((queue) => queue.items.length > 0);
      if (activeQueues.length === 0) break;

      if (pointer >= activeQueues.length) pointer = 0;
      const currentQueue = activeQueues[pointer];
      const course = currentQueue.items.shift();

      if (course) {
        assignments.push({ day, course, column: currentQueue.column });
      }

      pointer = activeQueues.length <= 1 ? 0 : (pointer + 1) % activeQueues.length;
    }

    return assignments;
  };

  const getAutoScheduledCourseTitle = (rawTitle: string) => {
    const trimmedTitle = rawTitle.trim();
    if (!trimmedTitle) return rawTitle;

    const cleanedTitle = trimmedTitle
      .replace(/^\s*[（(]\d+[)）]\s*/, "")
      .replace(/^\s*[①②③④⑤⑥⑦⑧⑨⑩]\s*/, "")
      .replace(/^\s*第?\d+(?:\.\d+)*(?:课|讲|节|章|集|篇)\s*[-—_:：.、）)]*\s*/u, "")
      .replace(/^\s*[一二三四五六七八九十百千]+\s*(?:课|讲|节|章|集|篇|[-—_:：.、）)])\s*/u, "")
      .replace(/^\s*\d+(?:\.\d+)+\s*[-—_:：.、）)]*\s*/, "")
      .replace(/^\s*\d+\s*[-—_:：.、）)]\s*/, "")
      .replace(/^\s*\d+\s+/u, "")
      .trim();

    return cleanedTitle || trimmedTitle;
  };

  const monthlyProjectionStats = useMemo(() => {
    const scheduledCountByColumn = new Map<string, number>();

    currentMonthAutoTodos
      .filter((todo) => todo.linked_board_item_id)
      .forEach((todo) => {
        const linkedBoardItem = boardItems.find((item) => item.id === todo.linked_board_item_id);
        if (!linkedBoardItem) return;
        scheduledCountByColumn.set(
          linkedBoardItem.column_id,
          (scheduledCountByColumn.get(linkedBoardItem.column_id) ?? 0) + 1
        );
      });

    const projectionByColumn = new Map<string, { scheduledThisMonth: number; expectedRemaining: number }>();
    boardColumns.forEach((column) => {
      const stats = boardColumnStats.get(column.id) || { total: 0, completed: 0, pending: 0 };
      const scheduledThisMonth = scheduledCountByColumn.get(column.id) ?? 0;
      projectionByColumn.set(column.id, {
        scheduledThisMonth,
        expectedRemaining: Math.max(0, stats.pending - scheduledThisMonth),
      });
    });

    return projectionByColumn;
  }, [boardColumns, boardColumnStats, boardItems, currentMonthAutoTodos]);

  // --- Interactions ---

  async function handleAuth() {
    setLoading(true);
    if (authMode === "signup") {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) alert(error.message);
      else alert("娉ㄥ唽鎴愬姛");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) alert(error.message);
    }
    setLoading(false);
  }
  async function logout() { await supabase.auth.signOut(); }

  const handleAddTodoWithAI = async () => {
    if (!newTodoText.trim()) return;
    await addTodo();
  };
  const handleToggleTodoWithAI = async (t: Todo) => {
    await toggleTodo(t);
  };
  const handleAddCountdownWithAI = async () => {
    await addCountdown();
  };
  const handleToggleBoardItemWithAI = async (item: BoardItem) => {
    await toggleBoardItem(item);
  };

  const handleClearAutoSchedule = async () => {
    if (!session?.user?.id || isClearingAutoSchedule || isAutoScheduling) return;

    const confirmed = window.confirm(
      "确定清空所有自动排课吗？这只会删除带“排课/自动排课”标记的课程，不会删除手动待办和手动日程。"
    );
    if (!confirmed) return;

    const userId = session.user.id;
    const previousTodos = todos;

    setIsClearingAutoSchedule(true);

    try {
      const [{ error: deleteTodoError }, { error: deleteScheduleError }] = await Promise.all([
        supabase.from("todos").delete().eq("user_id", userId).or(SCHEDULED_COURSE_RECORD_FILTER),
        supabase.from("daily_schedule_items").delete().eq("user_id", userId).or(SCHEDULED_COURSE_RECORD_FILTER),
      ]);

      if (deleteTodoError) throw deleteTodoError;
      if (deleteScheduleError) throw deleteScheduleError;

      setTodos((current) => current.filter((todo) => !isScheduledCourseRecord(todo)));
      setCurrentMonthAutoTodos([]);
      setScheduleRefreshToken((value) => value + 1);
      showToast("已清空所有自动排课。");
    } catch (error) {
      setTodos(previousTodos);
      setScheduleRefreshToken((value) => value + 1);

      const errorMessage =
        error && typeof error === "object" && "message" in error && typeof error.message === "string"
          ? error.message
          : "清空排课失败，请稍后重试。";
      showToast(errorMessage, "error");
    } finally {
      setIsClearingAutoSchedule(false);
    }
  };

  const handleAutoScheduleMonthVideos = async () => {
    if (!session?.user?.id || isAutoScheduling || isClearingAutoSchedule) return;

    const userId = session.user.id;
    const todayDate = today ?? new Date();
    const todayStr = format(todayDate, "yyyy-MM-dd");
    const previousTodos = todos;
    const visibleMonthDate = monthCursor ?? todayDate;
    const visibleMonthStart = format(startOfWeek(startOfMonth(visibleMonthDate), { weekStartsOn: 0 }), "yyyy-MM-dd");
    const visibleMonthEnd = format(endOfWeek(endOfMonth(visibleMonthDate), { weekStartsOn: 0 }), "yyyy-MM-dd");

    setIsAutoScheduling(true);

    try {
      const [
        { data: autoTodoRows, error: autoTodoError },
        { data: autoScheduleRows, error: autoScheduleError },
        { data: todayAutoTodoRows, error: todayAutoTodoError },
        { data: todayAutoScheduleRows, error: todayAutoScheduleError },
      ] = await Promise.all([
        supabase
          .from("todos")
          .select("id, day, text, completed, position, inserted_at, user_id, is_auto_scheduled, linked_board_item_id")
          .eq("user_id", userId)
          .or(SCHEDULED_COURSE_RECORD_FILTER)
          .gt("day", todayStr),
        supabase
          .from("daily_schedule_items")
          .select("id, schedule_date, linked_board_item_id")
          .eq("user_id", userId)
          .or(SCHEDULED_COURSE_RECORD_FILTER)
          .not("schedule_date", "is", null)
          .gt("schedule_date", todayStr),
        supabase
          .from("todos")
          .select("linked_board_item_id")
          .eq("user_id", userId)
          .or(SCHEDULED_COURSE_RECORD_FILTER)
          .eq("day", todayStr),
        supabase
          .from("daily_schedule_items")
          .select("linked_board_item_id")
          .eq("user_id", userId)
          .or(SCHEDULED_COURSE_RECORD_FILTER)
          .eq("schedule_date", todayStr),
      ]);

      if (autoTodoError) throw autoTodoError;
      if (autoScheduleError) throw autoScheduleError;
      if (todayAutoTodoError) throw todayAutoTodoError;
      if (todayAutoScheduleError) throw todayAutoScheduleError;

      const autoTodosInRange = (autoTodoRows as Todo[] | null) ?? [];
      const autoScheduleItemsInRange =
        ((autoScheduleRows as Array<{ id: string; schedule_date: string | null; linked_board_item_id: string | null }> | null) ?? []);
      const todayLockedBoardItemIds = new Set<string>(
        [
          ...(((todayAutoTodoRows as Array<{ linked_board_item_id: string | null }> | null) ?? []).map((row) => row.linked_board_item_id)),
          ...(((todayAutoScheduleRows as Array<{ linked_board_item_id: string | null }> | null) ?? []).map((row) => row.linked_board_item_id)),
        ].filter((value): value is string => Boolean(value))
      );

      const deletableTodoIds = autoTodosInRange.map((todo) => todo.id);
      const deletableScheduleIds = autoScheduleItemsInRange.map((item) => item.id);

      if (deletableTodoIds.length > 0) {
        const { error: deleteTodoError } = await supabase.from("todos").delete().in("id", deletableTodoIds);
        if (deleteTodoError) throw deleteTodoError;
      }

      if (deletableScheduleIds.length > 0) {
        const { error: deleteScheduleError } = await supabase
          .from("daily_schedule_items")
          .delete()
          .in("id", deletableScheduleIds);
        if (deleteScheduleError) throw deleteScheduleError;
      }

      const nextTodoBase = previousTodos.filter((todo) => !deletableTodoIds.includes(todo.id));

      const remainingTaskCount = boardItems.filter(
        (item) => !item.completed && !todayLockedBoardItemIds.has(item.id)
      ).length;

      if (remainingTaskCount === 0) {
        setTodos(nextTodoBase);
        setScheduleRefreshToken((value) => value + 1);
        showToast("今天之后没有可重新安排的未完成视频课。");
        return;
      }

      const futureStudyDays = getFutureStudyDays(remainingTaskCount);
      const assignments = buildRoundRobinAssignments(futureStudyDays, todayLockedBoardItemIds);
      if (assignments.length === 0) {
        setTodos(nextTodoBase);
        setScheduleRefreshToken((value) => value + 1);
        showToast("今天之后没有可重新安排的未完成视频课。", "error");
        return;
      }

      const optimisticTodos: Todo[] = assignments.map(({ day, course }, index) => ({
        id: `auto-temp-${day}-${course.id}-${index}`,
        user_id: userId,
        day,
        text: getAutoScheduledCourseTitle(course.content),
        completed: false,
        inserted_at: new Date().toISOString(),
        position: new Date().getTime() + index,
        is_auto_scheduled: true,
        linked_board_item_id: course.id,
      })).filter((todo) => todo.day >= visibleMonthStart && todo.day <= visibleMonthEnd);

      setTodos([...nextTodoBase, ...optimisticTodos]);

      const todoInsertRows = assignments.map(({ day, course }, index) => ({
        user_id: userId,
        day,
        text: getAutoScheduledCourseTitle(course.content),
        completed: false,
        position: new Date().getTime() + index,
        is_auto_scheduled: true,
        linked_board_item_id: course.id,
      }));

      const scheduleInsertRows = assignments.map(({ day, course, column }, index) => ({
        user_id: userId,
        period: "afternoon",
        schedule_date: day,
        start_time: "13:30",
        end_time: "17:00",
        title: getAutoScheduledCourseTitle(course.content),
        note: `自动排课｜${column.title}`,
        is_auto_scheduled: true,
        linked_board_item_id: course.id,
        position: 900000 + index,
      }));

      const [{ data: insertedTodos, error: insertTodoError }, { error: insertScheduleError }] = await Promise.all([
        supabase.from("todos").insert(todoInsertRows).select("*"),
        supabase.from("daily_schedule_items").insert(scheduleInsertRows),
      ]);

      if (insertTodoError) throw insertTodoError;
      if (insertScheduleError) throw insertScheduleError;

      const visibleInsertedTodos = (((insertedTodos as Todo[] | null) ?? [])).filter(
        (todo) => todo.day >= visibleMonthStart && todo.day <= visibleMonthEnd
      );
      setTodos([...nextTodoBase, ...visibleInsertedTodos]);
      setScheduleRefreshToken((value) => value + 1);
      showToast(`已重新安排今天之后的全部课程，共 ${assignments.length} 个学习日。`);
    } catch (error) {
      if (monthCursor) {
        const startObj = startOfWeek(startOfMonth(monthCursor), { weekStartsOn: 0 });
        const endObj = endOfWeek(endOfMonth(monthCursor), { weekStartsOn: 0 });
        const start = format(startObj, "yyyy-MM-dd");
        const end = format(endObj, "yyyy-MM-dd");
        const { data: latestTodos } = await supabase
          .from("todos")
          .select("*")
          .gte("day", start)
          .lte("day", end)
          .order("position");
        if (latestTodos) setTodos(latestTodos as Todo[]);
      } else {
        setTodos(previousTodos);
      }
      setScheduleRefreshToken((value) => value + 1);

      const errorMessage =
        error && typeof error === "object" && "message" in error && typeof error.message === "string"
          ? error.message
          : "智能排课失败，请稍后重试。";
      showToast(errorMessage, "error");
    } finally {
      setIsAutoScheduling(false);
    }
  };

  // --- CRUD ---
  async function addTodo() {
    if (!newTodoText.trim()) return;
    const newPos = new Date().getTime();
    const { data, error } = await supabase
      .from("todos")
      .insert({
        day: selectedDay,
        text: newTodoText.trim(),
        completed: false,
        position: newPos,
        user_id: session.user.id,
        color: newTodoColor,
      })
      .select("*")
      .single();
    if (error) return alert(error.message);
    setTodos((prev) => [...prev, data as Todo]);
    setNewTodoText("");
    setNewTodoColor(DEFAULT_TODO_COLOR);
  }
  async function toggleTodo(t: Todo) {
    const newStatus = !t.completed;
    const { data, error } = await supabase.from("todos").update({ completed: newStatus }).eq("id", t.id).select("*").single();
    if (error) return alert(error.message);
    setTodos((prev) => prev.map((x) => (x.id === t.id ? (data as Todo) : x)));

    if (t.linked_board_item_id) {
      try {
        await syncCompletionAcrossLinkedRecords({
          linkedBoardItemId: t.linked_board_item_id,
          completed: newStatus,
          day: t.day,
        });
      } catch (syncError) {
        await syncCompletionAcrossLinkedRecords({
          linkedBoardItemId: t.linked_board_item_id,
          completed: t.completed,
          day: t.day,
        }).catch(() => undefined);
        const message =
          syncError && typeof syncError === "object" && "message" in syncError && typeof syncError.message === "string"
            ? syncError.message
            : "同步完成状态失败，请稍后重试。";
        alert(message);
      }
    }
  }
  async function deleteTodo(t: Todo) { const { error } = await supabase.from("todos").delete().eq("id", t.id); if (!error) setTodos((prev) => prev.filter((x) => x.id !== t.id)); }
  async function addCountdown() { if (!newCountdownTitle.trim()) return; const pos = new Date().getTime(); const { data, error } = await supabase.from("countdowns").insert({ title: newCountdownTitle.trim(), target_date: newCountdownDate, user_id: session.user.id, position: pos }).select("*").single(); if (error) return alert(error.message); await supabase.from("todos").insert({ day: newCountdownDate, text: `倒计时：${newCountdownTitle.trim()}`, user_id: session.user.id, completed: false, position: pos }); setCountdowns((prev) => [...prev, data as Countdown]); setNewCountdownTitle(""); }
  async function deleteCountdown(id: string) { const { error } = await supabase.from("countdowns").delete().eq("id", id); if (!error) setCountdowns((prev) => prev.filter((x) => x.id !== id)); }
  async function saveMemoDocument(content: string) {
    if (!session?.user?.id) return;

    const normalizedContent = normalizeMemoHtml(content);
    const orderedMemos = [...memos].sort((a, b) => a.position - b.position);
    const primaryMemo = orderedMemos[0];
    const extraMemoIds = orderedMemos.slice(1).map((memo) => memo.id);

    setMemoSaveState("saving");

    if (!normalizedContent || isMemoDocumentEmpty(normalizedContent)) {
      const idsToDelete = orderedMemos.map((memo) => memo.id);
      if (idsToDelete.length > 0) {
        const { error } = await supabase.from("memos").delete().in("id", idsToDelete);
        if (error) {
          setMemoSaveState("error");
          throw error;
        }
      }
      setMemos([]);
      setMemoSaveState("saved");
      return;
    }

    if (primaryMemo) {
      const { error: updateError } = await supabase
        .from("memos")
        .update({ content: normalizedContent })
        .eq("id", primaryMemo.id);
      if (updateError) {
        setMemoSaveState("error");
        throw updateError;
      }

      if (extraMemoIds.length > 0) {
        const { error: deleteExtraError } = await supabase.from("memos").delete().in("id", extraMemoIds);
        if (deleteExtraError) {
          setMemoSaveState("error");
          throw deleteExtraError;
        }
      }

      setMemos([{ ...primaryMemo, content: normalizedContent }]);
      setMemoSaveState("saved");
      return;
    }

    const pos = 1000;
    const { data, error } = await supabase
      .from("memos")
      .insert({ content: normalizedContent, user_id: session.user.id, position: pos })
      .select("*")
      .single();

    if (error) {
      setMemoSaveState("error");
      throw error;
    }

    setMemos([data as Memo]);
    setMemoSaveState("saved");
  }
  async function addBoardColumn() { if (!newColumnTitle.trim()) return; const pos = new Date().getTime(); const { data, error } = await supabase.from("board_columns").insert({ title: newColumnTitle.trim(), user_id: session.user.id, position: pos }).select("*").single(); if (error) return alert(error.message); setBoardColumns(prev => [...prev, data as BoardColumn]); setNewColumnTitle(""); }
  async function deleteBoardColumn(id: string) { if (!confirm("确定删除该列吗？")) return; const { error } = await supabase.from("board_columns").delete().eq("id", id); if (!error) { setBoardColumns(prev => prev.filter(c => c.id !== id)); setBoardItems(prev => prev.filter(i => i.column_id !== id)); } }
  async function addBoardItem(columnId: string, textOverride?: string) { const text = textOverride || newItemText[columnId]; if (!text?.trim()) return; const pos = new Date().getTime(); const { data, error } = await supabase.from("board_items").insert({ column_id: columnId, content: text.trim(), user_id: session.user.id, position: pos }).select("*").single(); if (error) return alert(error.message); setBoardItems(prev => [...prev, data as BoardItem]); if (!textOverride) setNewItemText(prev => ({...prev, [columnId]: ""})); }
  async function toggleBoardItem(item: BoardItem) {
    const newStatus = !item.completed;
    const { data, error } = await supabase.from("board_items").update({ completed: newStatus }).eq("id", item.id).select("*").single();
    if (error) return alert(error.message);
    setBoardItems(prev => prev.map(i => i.id === item.id ? (data as BoardItem) : i));

    try {
      await syncCompletionAcrossLinkedRecords({
        linkedBoardItemId: item.id,
        completed: newStatus,
      });
    } catch (syncError) {
      await syncCompletionAcrossLinkedRecords({
        linkedBoardItemId: item.id,
        completed: item.completed,
      }).catch(() => undefined);
      const message =
        syncError && typeof syncError === "object" && "message" in syncError && typeof syncError.message === "string"
          ? syncError.message
          : "同步完成状态失败，请稍后重试。";
      alert(message);
    }
  }
  async function deleteBoardItem(id: string) { const { error } = await supabase.from("board_items").delete().eq("id", id); if (!error) setBoardItems(prev => prev.filter(i => i.id !== id)); }
  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => { /* unchanged logic */ };
  const triggerImageUpload = (colId: string) => { setActiveUploadColId(colId); fileInputRef.current?.click(); };
  const startEdit = (id: string, text: string, type: EditTarget['type']) => { setEditTarget({ id, type }); setEditText(text); };
  const saveEdit = async () => { if (!editTarget || !editText.trim()) { setEditTarget(null); return; } const { id, type } = editTarget; const text = editText.trim(); if (type === 'TODO') { await supabase.from("todos").update({ text }).eq("id", id); setTodos(prev => prev.map(i => i.id === id ? { ...i, text } : i)); } else if (type === 'COUNTDOWN') { await supabase.from("countdowns").update({ title: text }).eq("id", id); setCountdowns(prev => prev.map(i => i.id === id ? { ...i, title: text } : i)); } else if (type === 'MEMO') { await supabase.from("memos").update({ content: text }).eq("id", id); setMemos(prev => prev.map(i => i.id === id ? { ...i, content: text } : i)); } else if (type === 'COL') { await supabase.from("board_columns").update({ title: text }).eq("id", id); setBoardColumns(prev => prev.map(i => i.id === id ? { ...i, title: text } : i)); } else if (type === 'ITEM') { await supabase.from("board_items").update({ content: text }).eq("id", id); setBoardItems(prev => prev.map(i => i.id === id ? { ...i, content: text } : i)); } setEditTarget(null); };
  const renderEditInput = () => ( <input autoFocus className="flex-1 bg-blue-50/50 px-2 py-1 rounded outline-none text-slate-700 font-medium min-w-0" value={editText} onChange={(e) => setEditText(e.target.value)} onBlur={saveEdit} onKeyDown={(e) => e.key === "Enter" && saveEdit()} /> );
  
  const getCountdownInfo = (targetDateStr: string, insertedAtStr: string) => { 
      if (!today) return { days: 0, progress: 0, isPast: false }; 
      const now = new Date(); const target = parseISO(targetDateStr); target.setHours(0,0,0,0); const start = parseISO(insertedAtStr); start.setHours(0,0,0,0); 
      const diffDays = differenceInDays(target, new Date(now.getFullYear(), now.getMonth(), now.getDate())); const isPast = diffDays < 0; const daysAbs = Math.abs(diffDays); 
      let progress = 0; if (isPast) progress = 100; else { const total = differenceInDays(target, start); const gone = differenceInDays(new Date(now.getFullYear(), now.getMonth(), now.getDate()), start); progress = total<=0 ? 100 : Math.min(100, Math.max(5, (gone/total)*100)); } 
      return { days: daysAbs, progress, isPast }; 
  };
  
  const onDragEnd = async (result: DropResult) => {
    const { source, destination, type } = result;
    if (!destination) return;

    if (type === "TODO") {
      const items = Array.from(activeTodos);
      const [moved] = items.splice(source.index, 1);
      items.splice(destination.index, 0, moved);
      const newItems = items.map((i, idx) => ({ ...i, position: idx * 1000 + 1000 }));
      const others = todos.filter((t) => t.day !== selectedDay || t.completed);
      setTodos([...others, ...newItems]);
      await Promise.all(
        newItems.map((i) =>
          supabase.from("todos").update({ position: i.position }).eq("id", i.id)
        )
      );
      return;
    }

    if (type === "MEMO") {
      const items = Array.from(memos);
      const [moved] = items.splice(source.index, 1);
      items.splice(destination.index, 0, moved);
      const newItems = items.map((i, idx) => ({ ...i, position: idx * 1000 + 1000 }));
      setMemos(newItems);
      await Promise.all(
        newItems.map((i) =>
          supabase.from("memos").update({ position: i.position }).eq("id", i.id)
        )
      );
    }
  };

  if (!session) {
    return (
      <div className="app-shell flex min-h-screen items-center justify-center p-4">
        <div className="surface-card w-full max-w-md rounded-[2rem] p-8 shadow-[0_32px_80px_rgba(124,87,43,0.14)]">
          <div className="mb-8 text-center">
            <p className="editorial-kicker mb-4">Welcome Back</p>
            <h1 className="font-display text-4xl text-slate-900">欢迎回来</h1>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              登录你的个人工作台，继续管理日历、待办、日程和学习进度。
            </p>
          </div>

          <div className="space-y-4">
            <input
              className="w-full rounded-2xl border border-white/60 bg-white/80 px-5 py-3 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
              placeholder="邮箱"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <input
              type="password"
              className="w-full rounded-2xl border border-white/60 bg-white/80 px-5 py-3 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
              placeholder="密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              className="w-full rounded-full bg-slate-900 py-3.5 font-bold text-white shadow-[0_18px_38px_rgba(15,23,42,0.18)] transition hover:-translate-y-0.5 hover:bg-slate-800"
              onClick={handleAuth}
            >
              {loading ? "处理中..." : authMode === "login" ? "登录" : "注册"}
            </button>
          </div>

          <button
            className="mt-5 w-full text-center text-sm text-slate-500 transition hover:text-slate-900"
            onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}
          >
            {authMode === "login" ? "创建账号" : "返回登录"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <DragDropContext onDragEnd={onDragEnd}>
    {/* 闂傚倸鍊搁崐鎼佸磹閹间礁纾归柟闂寸绾惧綊鏌熼梻瀵割槮缁炬儳缍婇弻鐔兼⒒鐎靛壊妲紒鐐劤缂嶅﹪寮婚悢鍏尖拻閻庨潧澹婂Σ顔剧磼閻愵剙鍔ょ紓宥咃躬瀵鎮㈤崗灏栨嫽闁诲酣娼ф竟濠偽ｉ鍓х＜闁绘劦鍓欓崝銈囩磽瀹ュ拑韬€殿喖顭烽幃銏ゅ礂鐏忔牗瀚介梺璇查叄濞佳勭珶婵犲伣锝夘敊閸撗咃紲闂佽鍨庨崘锝嗗瘱闂備胶顢婂▍鏇㈠箲閸ヮ剙鐏抽柡鍐ㄧ墕缁€鍐┿亜韫囧海顦﹀ù婊堢畺閺屻劌鈹戦崱娆忓毈缂備降鍔岄妶鎼佸蓟閻斿吋鍎岄柛婵勫劤琚﹂梻浣告惈閻绱炴笟鈧妴浣割潨閳ь剟骞冨▎鎾崇妞ゆ挾鍣ュΛ褔姊婚崒娆戠獢婵炰匠鍏炬稑鈻庨幋鐐存闂佸湱鍎ら〃鎰礊閺嶃劎绡€闂傚牊渚楅崕鎰版煛閸涱喚鍙€闁哄本绋戦埥澶愬础閻愬樊娼绘俊鐐€戦崕鏌ユ嚌妤ｅ啫鐓橀柟瀵稿仜缁犵娀姊虹粙鍖℃敾妞ゃ劌妫濋獮鍫ュΩ閳哄倸鈧鏌﹀Ο渚Ш闁挎稒鐩铏圭磼濡搫顫庨梺绋跨昂閸婃繂鐣烽幋鐘亾閿濆骸鏋熼柣鎾跺枑娣囧﹪顢涘┑鍡楁優濠电姭鍋撳ù鐘差儐閻撳啰鎲稿鍫濈婵炴垶纰嶉鑺ユ叏濮楀棗澧婚柛銈嗘礋閺屸剝寰勭€ｎ亞鍔稿┑鐐茬毞閺呯姴顕ｉ崼鏇為唶婵﹩鍘藉▓銊╂⒑闂堟稓绠為柛濠冪墵閸╂盯骞掗幊銊ョ秺閺佹劙宕奸锝囩Х闂備胶顭堥鍥ㄧ箾閳ь剟鏌＄仦鍓р姇闁诡垱妫冩慨鈧幒铏閵忋倖鍊甸悷娆忓缁€鍐磼椤旇姤宕岀€殿噮鍋婂畷姗€顢欓懖鈺嬬床婵犳鍠楅敃鈺呭储妤ｅ啫鐒垫い鎺戭槸婢у瓨鎱ㄦ繝鍐┿仢鐎规洏鍔嶇换婵嬪磼濮ｆ寧娲熷娲传閵夈儛锝嗐亜閵娿儻韬鐐插暣閺佹捇鎮╅崣鍌樺姂閺屽秹宕崟顐熷亾婵犳艾鍌ㄩ柟闂寸劍閳锋垿鏌熼懖鈺佷粶闁告梹鎸抽弻锝夊箻瀹曞洤顣洪梺宕囩帛閹瑰洤顕ｉ鈧灋闁汇垹鐏氶崵鈧銈庡幑閸旀垵鐣锋總绋款潊闁靛繆鍓濋惁鎺戔攽閻樻剚鍟忛柛鐘崇墵閺佸啴濡舵径濠勵啇濡炪倖鍔х徊鎯р枍韫囨稒鈷掑ù锝堫潐閸嬬娀鏌涙惔銏㈢煉闁糕斁鍋撳銈嗗笒鐎氼剛澹曟繝姘厵闁绘劦鍓涚粣鐐烘煛閸愩劎澧曠€瑰憡绻冮妵鍕箻鐠轰警鈧挾绱掗柆宥勬喚婵﹦绮幏鍛驳鐎ｎ偆绉烽柣搴ゎ潐濞叉﹢鏁冮姀鐘垫殾婵炲樊浜滈崘鈧悷婊冪箻瀵娊鏁冮崒娑氬幈濠电偛妫楀ù姘ｉ搹鍦＜闁抽敮鍋撻柛瀣崌濮婂宕掑顑藉亾閹间焦鍋嬪┑鐘插閻瑩鏌熼悜妯虹劸闁哥喎鎳忕换婵嬫濞戞艾鈪辩紒鐐劤閵堟悂寮诲澶嬬叆妞ゆ牗鐭竟鏇㈡⒒娴ｄ警鐒炬い鎴濇楠炴垿宕惰濞兼牜绱撴担鑲℃垶鍒婇弶鎴欌偓鎺戭潩閻撳海浠梺鍛婃⒐閹倸顫忓ú顏勪紶闁告洦鍘奸埛鍫ユ⒑閸涘﹥灏伴柣鈺婂灠閻ｅ嘲顫濈捄铏诡唺闂佺懓顕慨闈涒枔閺囥垺鈷戦柛娑橈攻椤ュ棝鏌涚€ｎ偄濮嶇€规洘顨呴～婊堝焵椤掆偓閻ｅ嘲煤椤忓嫮鍔﹀銈嗗笂闂勫秵绂嶅鍫熺厵闁绘垶锚閻忋儲銇勮箛锝勯偗闁哄苯绉归弻銊р偓锝庝簽閻熴劑姊婚崶褜妯€闁哄被鍔岄埞鎴﹀幢濡ゅ﹣绱撴俊鐐€栫敮鐐哄窗閺嶎厼钃熼柨婵嗩槸缁犳娊鏌￠崒姘ヤ粧濠㈣娲熷娲濞戞瑦鎮欓柣搴㈢煯閸楁娊鎮伴閿亾閿濆骸鏋熼柛濠勫厴閺屻倗鍠婇崡鐐插箰闂佽鍣紞浣割潖缂佹ɑ濯撮柣鎴灻▓宀€绱撴担鍝勑㈢紒澶屾嚀閻ｉ娑甸崨顐℃睏闂佸湱鍎ら崹褰掑储閹绢喗鈷戦柣鐔煎亰閸ょ喎鈹戦鍛籍鐎规洘鍨块獮妯肩磼濡粯鐝抽梺鍦帶閻°劎鎹㈤崘顔肩闁挎繂顦伴埛鎴犵棯椤撶偞鍣圭悮姘攽閻愯泛鐨洪柛鐘崇墵閻涱噣宕橀妸搴㈡瀹曘劑顢涘渚垮亰闂傚倷绀佹竟濠囨偂閸儱绐楅柡宥冨妽閸欏繘骞栫划瑙勵潑婵炴挸顭烽弻鏇㈠醇濠靛牏顔囬梺浼欓檮缁捇寮诲☉銏犖╅柕濞垮€曢幆鍫ユ⒑闁偛鑻晶瀛樼箾娴ｅ啿娲ゅ洿闂佸綊妫跨粈浣虹不閺嶎厽鐓冮柛婵嗗閺嗙喓鐥幆褍鎮戝ǎ鍥э躬椤㈡稑顭ㄩ崘銊ょ帛婵°倗濮烽崑娑㈡偋閹炬剚娼栫紓浣股戞刊鎾煕濞戞﹫鏀婚柛搴㈡尭閳规垿鎮欓懠顒佸嬀闂佹悶鍔忓Λ鍕偩瀹勬壋鏀介柛顐ｇ矋閸曞啴姊虹紒妯哄Е闁告挻宀搁幃闈涚暋闁附瀵岄梺闈涚墕濡瑩鍩涢幒妤佺厸闁告粈绀佹禍鐐电磼椤斿墽甯涢柕鍫秮瀹曟﹢鍩￠崘銊ョ疄濠电姷鏁告慨鎾晝閵堝鐤い鎰剁畱濮规煡鏌ｉ弮鍥仩缁惧墽鍘ч…鍧楁嚋瀵版浜鎼佹偄閸忚偐鍘垫繛鎾磋壘閻忔繃淇婇悾宀€纾肩紓浣诡焽缁犵偟鈧娲樼敮鈩冧繆閸洖鐐婄憸搴ㄥ磹椤栫偞鈷戦悹鍥у级閸炲銇勯銏╂Ц閻撱倖淇婇姘倯闁哄棙绮撻弻鐔兼倻濮楀棙顓虹紓鍌氱У閻楁鎹㈠┑瀣棃婵炴垵宕崜楣冩⒑鏉炴壆顦﹂悗姘嵆楠炲啳銇愰幒鎴犵暢闂佸湱鍎ら崹鐢糕€栨径鎰拺闁告繂瀚崳褰掓煏閸埄鐒炬い顐㈢箲缁绘繂顫濋鍌︾床婵犵數鍋涘Λ娆撳垂閸偂绻嗗ù鐘差儐閳锋垿鎮归崶锝傚亾閾忣偆浜梻浣虹帛閻楁粓宕㈣閹儳鐣￠幍铏杸闂佺硶鍓濋悷锕€鈻撻弴銏♀拺闁告稑锕ユ径鍕煕閹惧鎳勭紒鍌氱Ч椤㈡盯鎮欑划瑙勫缂傚倸鍊烽悞锕佹懌闁诲繐娴氶崣鍐箖濡ゅ懎鍨傛い鎰╁灪鐠囩偤鎮楃憴鍕闁轰浇顕ч锝夊箻椤旇棄鈧兘鏌嶉崫鍕偓褰掑级閹间焦鈷掑ù锝堟鐢盯鏌ㄥ杈╂／缂備降鍨瑰顕€鏌曢崱妤€鈧灝顕ｆ繝姘ㄩ柨鏃€鍎抽獮鎰版⒒娴ｅ憡鍟炲〒姘殜瀹曚即寮介銏㈢瓘缂傚倷鐒﹁彠濞存粍绮嶉妵鍕箻椤栨艾鈷夌紒缁㈠幖閻栧ジ寮婚悢鍏煎仭闁哄顑欐导鍐⒑鐠団€虫珮闁革綇绲介锝夊醇閺囩偟顓哄┑鐘茬仛閸旀牕霉閸℃绡€缁炬澘顦辩壕鍧楁煕鐎ｎ偄鐏寸€规洘鍔欏浠嬵敇閻愭鍞堕梺鑽ゅТ濞层倕螣婵犲倶鈧帗绻濆顓犲弮濠碘槅鍨拃锕€螣閸喓绠鹃柛蹇氬亹婢ь剛绱掔紒妯尖槈妞ゆ柨绻橀、娆撴嚒閵堝洦鏅ㄧ紓鍌氬€烽懗鑸垫叏閹惰棄纭€闁瑰墎鏅畵渚€鏌″鍐ㄥ缂傚秴娲弻娑㈠箻濡も偓鐎氼剚绂掕ぐ鎺撯拻濞达綁顥撴稉鑼磽瀹ュ嫮顦︽い顓炴穿椤﹀綊鏌涢埡鍐ㄤ槐妤犵偛顑夐弫鍐焵椤掑嫭鍋傞柨鐔哄У閻撴洟鏌嶉埡浣告殧濞寸媴绠撻弻銈夊礈闊參鍋楀┑顔硷攻濡炶棄鐣烽妸锔剧瘈閹艰揪绲芥慨鐓庘攽閻橆喖鐏柟铏崌閹囧箻鐠囪尙鐣哄┑鈽嗗灠閻ㄧ兘宕戦幘缁樻櫜閹肩补鍓濋悘宥夋⒑閹惰姤鏁遍柛銊ユ健瀵鈽夊Ο閿嬵潔濠殿喗顨呴悧濠囧极閻愵剛绡€闁靛骏绲剧涵楣冩倵濮橆偄宓嗙€殿喛顕ч埥澶婎潩閿濆懍澹曢梺鎸庣☉瀹曨剟宕埡鍌滅彾闁哄洢鍨洪埛鎺楁煕鐏炲墽鎳勭紒浣峰嵆閺屾洟宕辫箛鎾插闂傚倷鑳堕…鍫ヮ敄閸℃稑绠伴柟闂寸劍缁犳帡姊绘担铏瑰笡闁挎碍淇婇姘捐含鐎规洘娲熼獮鍥偋閸垹骞楅梻浣筋潐閸庢娊宕崸妤€姹查柨婵嗩槹閻撴稓鈧厜鍋撻悗锝庡墰閺嗙娀鏌ф导娆戝埌闁靛棙甯掗～婵嬫偂鎼达絼鐢婚梺杞扮閻楀﹥绌辨繝鍥ㄥ€锋い蹇撳閸嬫捇骞嬮敃鈧壕鍧楁煠绾板崬澧柛銊︾箘閳ь剙鍘滈崑鎾绘煕閺囥劌澧伴柣锝呭暱閳规垿鎮╅崹顐ｆ瘎婵犳鍠楅幐鎶藉极閸愵喖围闁搞儻绲芥禍鐐叏濡厧甯堕柡瀣ㄥ€楃槐鎺楊敊绾拌京鍚嬮梺璇″枟閻熲晠骞冨鍏剧喖鎮℃惔锛勵唶闂傚倷娴囬褏鎹㈤幒妤€纾婚柣妯绘た閺佸鎲告惔銊ョ疄闁靛ň鏅涚壕鍏肩節瑜庨崕铏閻愵剛绠鹃柛顐ｇ箘娴犮垽鏌＄€ｎ剙鏋戠紒缁樼洴瀹曟鎳栭埡鍌氭珯闂備浇顕х换鎴犳暜閳ユ剚娼栨繛宸簻缁犳氨鎲歌箛鏇犱笉濠电姵纰嶉悡鍐喐濠婂牆绀堟慨妯夸含閻瑩鏌熼幆褍顣抽柣顓炴閺屾盯寮撮妸銉т画闂佹娊鏀遍崹鍧楀箖瑜版帒鐐婇柕濞垮劤缁佸嘲顪冮妶鍡楃闁搞劍妞芥俊鐢稿礋椤栨氨鐫勯梺閫炲苯澧撮柟顔ㄥ洦鍋愰柤纰卞墯濞堢偓绻涢弶鎴濇倯婵炲吋鐟╁畷姗€鍩€椤掆偓椤啴濡堕崱妯洪瀺缂備礁顑呴悧鎾崇暦閹达箑绠荤紓浣股戝▍鍥⒑缁嬫寧婀扮紒瀣灴閸┾偓妞ゆ巻鍋撴い顓犲厴瀵鏁冮埀顒冪亽婵炴挻鍑归崹杈ㄦ櫏濠电姷顣介埀顒冩珪閳绘洟鏌涢幘璺烘瀻妞ゎ偄绻愮叅妞ゅ繐瀚粣娑欑節閻㈤潧孝闁哥噥鍋婅棟闁冲搫鎳忛埛鎴︽煙閼测晛浠滃┑陇妫勯…鍧楁偡閻楀牜妫ら梺鍛婂笚鐢€崇暦婵傜唯闁靛／灞拘炲┑锛勫亼閸婃牕顫忔繝姘柧妞ゆ劧绠戦崒銊︺亜韫囨挻鍣界紒鈾€鍋撻梻浣圭湽閸ㄨ棄顭囪閸┾偓妞ゆ帒顦悘锔锯偓瑙勬礃閿曘垽宕洪埄鍐╁閻犲洠鈧弶顫曢梻鍌欐祰椤曆冾潩閿曞偊缍栧鑸靛姇缁犳澘顪冪€ｎ亜顒㈡い鎰Г閹便劌顫滈崱妤€鈷掑┑鐐插悑閻楁粎妲愰幘瀛樺闁兼祴鍓濋崹鍫曞礆婵犲嫧鍋撻棃娑欐喐缁炬儳鍚嬬换娑㈠箣閻戝洣绶甸梺绋块缁绘垹鎹㈠☉銏犻唶妞ゆ劑鍨圭猾宥呪攽椤旂》鏀绘俊鐐舵閻ｇ兘濡搁敂鍓х槇闂佺鏈划鍫ュ箖閿濆鈷掑ù锝呮啞閹牓鏌熷畡閭﹀剶鐎规洘鍨垮畷鍗烆渻椤喚绉鐐叉喘閹囧醇濠靛啫浜鹃柣鎴ｅГ閸婂灚绻涢幋鐑嗕痪妞ゅ繐鐗滈弫渚€鏌熼崜褏甯涢柍閿嬪灴閺屾稑鈽夊鍫熸暰閻庤娲栫€氫即骞冨Ο璺ㄧ杸闁哄啫鍊归崳浼存倵鐟欏嫭绀冪紒璇茬墦楠炲啫顭ㄩ崼鐔锋疅闂侀潧顦崕浼存偨缂佹绡€闁汇垽娼у瓭闂佹寧娲忛崐妤呭焵椤掍礁鍤柛娆忓暣楠炲啴鏁撻悩鍙傘劑鏌嶉崫鍕偓濠氬储娴犲鈷戦柟绋挎捣缁犳捇鏌熼崘鏌ヮ€楅崡鍗炩攽閻樺磭顣查柣鎾冲暣閹嘲鈻庤箛鎿冧患闂佽绻愰顓㈠焵椤掑喚娼愭繛鍙夌墪閻ｇ兘顢楅崟顐ゅ幒闁瑰吋鐣崝宀€绮诲☉娆嶄簻闁规崘娉涙牎濠电偛鐗撶粻鏍ь潖婵犳艾纾兼慨姗嗗厴閸嬫挻顦版惔锝囩劶婵炴挻鍩冮崑鎾搭殽閻愬樊妯€闁搞劌澧介幖鐐媴鐟欏嫨浠㈤梺杞扮閸熸潙鐣烽幒鎴僵濡插本鐗楄ⅶ婵犵數濮甸鏍窗濡ゅ懎桅婵炴垯鍨圭壕濠氭煙閻愵剚鍎楁繛鍫滅矙閺岋綁骞囬姘辨缂備胶濮抽崡鎶藉箖閿熺姴围闁糕剝鍔掔花濠氭椤愩垺澶勯柟绋款煼瀹曟娊骞庨懞銉у幍闂備礁鐏濋鍡涘Φ濠靛洦鍙忓┑鐘插暞閵囨繄鈧娲忛崝宥囨崲濠靛绀嬮柕濠忓瘜濞兼棃姊婚崒娆戝妽閻庣瑳鍏犳椽鍩￠崒娆戠畾闂佹悶鍎弲娑㈠垂濠靛棌鏀介柣妯虹枃婢规绱掗悩鍝勫惞缂佽鲸鎸婚幏鍛叏閹搭厺閭柛鈹惧亾濡炪倖宸婚崑鎾绘煟韫囨柨鍝烘鐐茬墦婵℃悂濡烽钘夌紦闂備胶纭堕崜婵嬨€冮崨杈剧稏闁宠桨璁查弨浠嬫煃閳轰礁鏆欑紒鑼帛閵囧嫰顢橀悙鍙壭╅梺浼欑悼閸忔﹢寮幘缁樺亹鐎规洖娲ゆ慨鎼佹煟鎼达紕鐣柛搴″船铻炴繛鎴欏灩閸屻劑姊洪鈧粔鐢杆夋繝鍐︿簻闁规壋鏅涢悘顏勵熆鐠哄搫顏紒缁樼〒閹风姾顦撮柣锝囨暩閳ь剝顫夊ú妯好洪悢鐓庣畺闁冲搫鍟崯鎴澝归敐鍥у妺闁搞倐鍋撴俊鐐€ら崢褰掑礉閹存繄鏆﹂柣鏃傗拡閺佸洭鏌ｅ鈧褏鏁妸鈺傗拻闁稿本鐟чˇ锕傛煙绾板崬浜伴柟顖氭湰瀵板嫮浠﹂幆褍绨ユ繝鐢靛█濞佳兾涘☉銏犳辈闁挎洖鍊归悡娆愩亜閺嶎偄浠滃ù婊呭娣囧﹪鎳犻鈧敮鑸点亜椤忓嫬鏆ｅ┑鈥崇埣瀹曟﹢濡搁妷銉渐缂傚倸鍊风欢锟犲窗閺嶎偆鐭撻柛顐ｆ礀缁犳煡鏌曡箛鏇炐涙俊鎻掔墛閹便劌顫滈崱妤€绠归梺缁樼箑閸楁娊骞冨畡閭︾叆闁告劦鈧垎鍥ㄧ厪闁糕剝顨嗛崵鍥ㄣ亜閵忊槅娈滅€规洘甯掗…銊╁椽閸愵亜绨ユ繝纰夌磿閸嬫垿宕愰弽褜娼栧┑鐘宠壘閻撴洟鏌涢鐘插姕闁稿鍊块弻娑滅疀閺囨瀚涘┑鐐茬墔缁瑩寮婚敐澶婄疀妞ゆ挾鍠撶粙鍥р攽閻愬瓨鍎楅柛鐘愁殜閵嗗啴濡烽埡鍌氣偓鐑藉级閸喎绀冮柍褜鍓濆▔鏇㈠焵椤掑喚娼愭繛鍙夘焽閸掓帒顓兼径濠勵唵闂佸憡绋戦悺銊╁磹缂佹ɑ鍙忔俊銈傚亾婵☆偅鐟х槐鐐碘偓锝庡枟閳锋帡鏌涚仦鎹愬闁逞屽墯閹倸鐣烽幇鐗堝€婚柤鎭掑劚閳ь剙娼￠弻銊╁即閻愭祴鍋撹ぐ鎺戠？闁瑰濮甸崰鎰版煟濡も偓閻楀棛绮幒妤佺厱闁靛鍎遍埀顒€娼″濠氭晝閳ь剝鐏掓繛鎾村嚬閸ㄩ亶鍩㈤幘缁樷拺缂備焦锚缁椦囨煛閸滀礁浜版鐐差槺缁瑥鈻庨幆褎鍊┑鐘灱濞夋盯顢栭崨顔绢浄闁告鍎愬〒濠氭煏閸繃顥為悘蹇ｄ邯閺屾盯濡搁敂濮愪虎闂佺硶鏅滈惄顖炵嵁閹烘绠犻柕濞垮劤缁夋椽鏌℃担鐟板鐎规洖鐖兼俊鎼佸Ψ閿旂偓娈繝纰夌磿閸嬫垿宕愰弽顬″搫螣閻撳骸鐏婇悗骞垮劚濞诧箑鐣烽崣澶岀闁瑰瓨鐟ラ悘鈺冪磼閻樺灚鏆柡宀€鍠栭幃婊兾熼悜鈺傚婵＄偑鍊栧鍦暜閿熺姴绠栨俊銈呭暞閸犲棝鏌涢弴銊ュ妞わ负鍔戝娲川婵犲啠鎷瑰┑鐐跺皺閸犳牕鐣峰ú顏呭€烽柛婵嗗椤撴椽姊洪幐搴㈢５闁稿鎸婚〃銉╂倷椤忓嫮浠剧紓浣虹帛閻╊垰鐣烽崡鐐嶇喖宕崟鍨秾濠碉紕鍋戦崐鏍ь潖閻熸噴鍝勎熼懡銈傛敵婵犵數濮村ú锕傚磹闁垮浜滈煫鍥ㄦ尭椤忋倝鏌涚€ｎ偅宕岀€殿喕绮欓、姗€鎮㈤摎鍌滅秿濠电姷鏁告慨鎾晝閵堝鍋嬮柛鈩冪懃椤ユ岸鏌涜椤ㄥ棝鎮″▎鎾寸厽婵°倐鍋撻柣妤€锕﹀▎銏ゅ蓟閵夛妇鍘搁柣搴岛閺呯偤宕楀畝鍕厓鐟滄粓宕滃▎鎴犱笉鐎广儱顦壕鍧楁⒑椤掆偓閸楁洟宕堕妸銉殼闁诲孩绋掗敋濞存粍顨婂铏圭磼濡崵鍙嗛梺鍛婅壘椤戝骞冮垾鏂ユ瀻闁瑰墽琛ラ幏鍝勵渻閵堝棙灏柛鏂块叄閹箖宕￠悜鍡欏數閻熸粌楠搁…鍨潨閳ь剟鍨鹃敃鍌涘殑妞ゆ牭绲炬瓏濠电姷鏁搁崑娑橆嚕閸洘鏅濋柕蹇娾偓鑼畾闂佹眹鍨婚…鍫㈢矆鐎ｎ偁浜滈柡宥冨妿閳洘绻涢崨顓燁棦闁哄矉缍侀幃鈺呭矗婢跺备鏁嶉梺璇茬箰缁绘垿鎮烽敂鍓х焿闁圭儤顨呯粻鐟懊归敐鍛辅闁归攱妞藉铏圭磼濡搫顫戝┑鈽嗗亜鐎氭澘鐣峰┑瀣仺闁汇垻鏁搁敍婊堟⒑缂佹﹩鐒炬繛鍛礈娴滄悂寮舵竟鍐查叄瀹曟儼顧傞棅顒夊墯椤ㄣ儵鎮欑€电顫ч梺鐟板槻閹虫ê鐣烽锕€唯闁靛鍎抽鍥р攽閻樺灚鏆╅柛瀣█楠炴捇顢旈崱妤冪瓘闂佸吋绁撮弲婊勫垔娴煎瓨鐓ラ柡鍥殔娴滈箖鏌涘Δ鍕惈闁瑰弶鎮傞幃褔宕煎┑鍫㈡嚃闂備焦濞婇弨杈╂暜閹烘绠掗梻浣瑰缁诲倿骞婅箛娑樼疅闁归棿鐒﹂悡娑㈡倵閿濆簼绨婚柡鍡秮閺岋紕浠﹂悙顒傤槹閻庤娲濈划鍓х不濞戙垹绠婚柟缁樺俯濡粓姊婚崒姘偓鎼佸磹閻戣姤鍤勯柛顐ｆ磵閳ь剨绠撳畷濂稿Ψ椤旇姤娅堥梻浣虹《閸撴繄绮欓幋鐘典笉濞寸厧鐡ㄩ悡鏇㈡煙閻愵剦娈旈悗姘槻椤洭鎮㈤崗灏栨嫼闂侀潻瀵岄崢濂稿礉鐎ｎ偁浜滈柕濞垮劜閸ｆ椽鏌涙惔顔间喊婵﹦绮粭鐔煎焵椤掆偓椤洩顦归挊婵喢归悩宸剰缂佹劖顨嗛幈銊ノ熼幐搴ｃ€愰柣鐔哥懕缁犳捇骞冨Δ鍛櫜閹煎瓨绻勯幐澶愭⒑鐞涒€充壕闂佸吋浜介崕顖涚濠婂牊鐓涢柛鎰╁妼閳ь剙鐖奸崺鈧い鎺嗗亾妞ゆ垵顦锝夊Ω瑜忕壕鍏间繆椤栨碍璐＄紒鐘冲哺濮婅櫣绱掑Ο鍝勵潔婵犮垻鎳撳Λ婵嬪箚鐏炶В鏋庨柟鎯ь嚟閸樿棄鈹戦悙鏉戠仴鐎规洦鍓欓埢宥咁吋閸♀晜顔旈梺缁樺姇瀵爼宕板Ο姹囦簻闁靛繆妲勯懓鍧楁煙椤斿搫鐏╅柣锝忕節瀵墎鎷犳穱鍗炩偓婵嗩潖婵犳艾纾兼繛鍡樺灩閻涖垹鈹戦悙鏉垮皟闁稿繒濮烽幊鎾伙綖濠靛鏁嗗璺鸿嫰閺佺鈹戦悙鑸靛涧缂佹彃娼″畷鏇㈠Χ婢舵稓绋忛梺鍝勬储閸ㄥ湱鐥閺屾盯顢曢敐鍥舵殹濠电偛鎳庡ú銊╂儉椤忓牆鐭楅柕澹懐鍘梻浣告惈閺堫剛绮欓幘瀵割浄闁挎洖鍊哥粈鍫㈡喐鎼淬劌闂い鏍ㄥ嚬濞撳鏌曢崼婵囶棡闁绘挶鍎查妵鍕晜閻愵剚姣堥悗娈垮枦椤曆囧煡婢跺娼╅柨婵嗘噸婢规洟姊洪幐搴ｇ畵濡ょ姴鎲＄粋宥呪攽鐎ｎ偄鈧爼鐓崶椋庡埌鐎殿噮鍣ｉ弻锛勪沪閻愵剛顦伴悗瑙勬礀瀹曨剝鐏掗梺鎯х箰濠€閬嶅箠閸℃ü绻嗛柣鎰典簻閳ь兙鍊濆畷鎴﹀川椤栨稑搴婇梺鍓插亖閸庨亶寮告笟鈧弻鐔兼偋閸喓鍑￠悗鐟版啞缁诲啴濡甸崟顖氱闁糕剝銇炴竟鏇熶繆閻愵亜鈧垿宕曢幓鎺旀殕缂佸顑欏鏍煣韫囨凹娼愰悗姘哺閺屾稑鈻庤箛锝喰﹂梺琛″亾妞ゆ挾鍎愬〒濠氭煏閸繈顎楀ù婊勭矋閵囧嫰鏁傜拠鑼化闂佸憡鐟ラ幊妯何涢崨鎼晝闁靛繆鈧剚妲辩紓鍌欑椤戝棝宕圭憴鍕彾闁哄洢鍨归柨銈嗕繆閵堝嫯鍏岄柛妯圭矙濮婃椽妫冨☉姘辩杽闂佺硶鏅涚€氫即骞冮悙鍝勭鐟滃繒澹曟總鍛婄厽婵☆垵娅ｉ敍宥咁熆瑜忛弫濠氬蓟閳ュ磭鏆嗛悗锝庡墰琚︽俊銈囧Х閸嬫盯顢栨径鎰瀬闁圭増婢橀獮銏ゆ煃閸濆嫬浜炴俊顐㈠缁辨捇宕掑顑藉亾閻戣姤鍤勯柤绋跨仛閸欏繘姊洪崹顕呭剱闁告瑥绻橀弻鐔虹磼閵忕姵鐏堥梺缁樻尰閿曘垽寮婚悢鍛婄秶濡わ絽鍟宥夋⒑缁嬫鍎愰柛鏃€鐟╁濠氭偄閾忓湱锛滃┑鈽嗗灠閹碱偄顭囬幋锔解拺缂佸顑欓崕鎰版煙閻熺増鍠樻鐐诧躬閺佹捇鎮╅崣鍌冨洦鐓曢柕澶堝灪濞呭洭鏌涘Ο鐓幮ｇ紒缁樼箞閹粙妫冨☉妤冩崟婵犵妲呴崹浼存晝閵壯呯焿鐎广儱鎳夐弨浠嬫倵閿濆骸浜滃ù婊勵殔閳规垿鎮欓崣澶樻！闂佸憡姊归崹鍓佺矉瀹ュ拋鐓ラ柛顐ゅ枔閸樻悂姊洪幖鐐插姉闁哄懏绋掔粋鎺楁晝閸屾稓鍘遍梺鎸庣箓濡瑩宕愰幇顓熷弿濠电姴鍟妵婵囥亜閵忊槅鐒炬い锔界叀閺岋綀绠涢妷褏袦闂佸搫鑻粔鐑铰ㄦ笟鈧弻娑㈠箻鐎靛摜鐤勯梺鎸庣箘閸嬬偛顕ラ崟顒傜闁圭儤顨堢槐鎵磼閻樺磭鈽夐柍钘夘槸铻ｇ痪鎷岄哺鍟搁梻鍌氬€烽懗鍫曘€佹繝鍥х妞ゅ繐妫欑€氬鏌ｉ弮鍌氬付闁绘帒鐏氶妵鍕箣閿濆棛銆婂銈忚缁犳捇寮诲澶嬪癄濠㈣埖蓱绗戞俊鐐€ら崑鍛垝閹惧磭鏆﹂柛妤冨亹閺嬪酣鐓崶銊﹀鞍閺夊牆鐗撳濠氬磼濮橆兘鍋撴搴ｇ焼濞撴埃鍋撴鐐差樀閸ㄥ墽鎼炬担瑙勩仢闁轰礁鍟村畷鎺戭潩妲屾牗肖闂傚倷鐒︾€笛兠洪弽顓炵９闁归棿鐒﹂崑顏呫亜閺冨牊鏆滈柛瀣崌瀹曟寰勬繝浣割棜闂傚倷绀侀幉鈥趁洪敃鍌氱婵せ鍋撴鐐茬箳缁辨帒螣閼测晩鍟庨梺鍝勵槸閻楀棙鏅舵禒瀣畺濠靛倸鎲￠悡鐔兼煃閳轰礁鏆炴い銉ョ墢閳ь剝顫夊ú鐔奉焽瑜旈崺銏℃償閵娿儳鐤€濡炪倖鎸鹃崑娑欏鎼淬垻绡€婵炲牆鐏濋弸鐔搞亜閵娿儲鍤囬柟顔ㄥ棛鐤€婵炴垶鐟ユ禒濂告⒑濮瑰洤鐏╅柟璇х節閹繝濡烽敂鍓х槇闂傚倸鐗婄粙鎾存櫠閺囩伝褰掓偑閸涱収娲梺閫炲苯澧柣蹇旇壘椤灝螣鐏忔牕浜炬慨妯煎帶楠炴﹢鏌熼獮鍨仼闁宠棄顦垫慨鈧柣妯活問閸炴椽姊绘担鐑樺殌妞ゆ洦鍙冨畷鎴︽倷閸濆嫮锛熼梺鐟板⒔缁垶鎮￠敐鍚ゅ綊宕楅懖鈺傚櫘缂備礁顦介崳锝夊蓟閿涘嫪娌柛鎾楀瞼浼囩紓鍌欒兌婵敻鎯勯鐐靛祦婵せ鍋撻柟鐓庣秺椤㈡洟鍩楅埡浣峰濡炪倖鐗楅崺鍐绩娴犲鐓熼柟閭﹀灠閻ㄥ搫顭胯濡啴寮诲☉妯滄棃鍩€椤掑嫬鐤柛褎顨愮紞鏍叓閸ャ劍濯兼繛宸憾閺佸倿鏌涢弴銊ュ缂佷浇鍩栨穱濠囨倷椤忓嫧鍋撻弽顓炵濡わ絽鍟壕缁樼箾閹寸偟鎳佺紒璇叉缁绘稑顔忛鑽ゅ嚬闂佹娊鏀遍崹鍨潖婵犳艾閱囬柣鏃囥€€婵洦绻濋姀锝嗙【閻庢矮鍗冲濠氭晲婢跺﹦鍘告繝鐢靛Т閸婄粯绂掗幖浣瑰€甸悷娆忓缁€鍐╀繆閻愭壆鐭欑€规洘妞介崺鈧い鎺嶉檷娴滄粓鏌熼崫鍕ф俊鎯у槻闇夋繝濠傚閻帡鏌″畝鈧崰鏍箖濠婂吘鐔兼惞閻熸澘绗岄梻鍌欑閹测€愁潖婵犳艾绐楅柡宥庡幖閽冪喖鏌ㄥ┑鍡╂Ч闁哄懏褰冮…璺ㄦ崉娓氼垰鍓遍梻浣诡儥閸欏啫顫忛搹鍏夊亾閸︻厼顎屾繛鍏煎姍閺屾盯濡搁妷锕€浠撮悗瑙勬礃濡炶棄鐣烽悢纰辨晬婵﹢纭稿Σ浼存⒒娴ｅ摜鏋冩俊妞煎妿閹峰寮婚妷銉э紱闂佽宕橀褏绮诲☉銏＄厽婵°倐鍋撻柣妤€绻樺畷銏ゆ焼瀹ュ棌鎷洪柣搴℃贡婵厼顭囬幇鐗堢厱閹兼番鍊栭悵顏堟煛閸涱厾鍩ｇ€殿喖顭锋俊鐑芥晜閹冪闂佽娴烽幊鎾垛偓姘煎枟閺呰泛螖閸涱參妫烽梺鎯х箰濠€杈╁閸忛棿绻嗛柕鍫濇噹閺嗘瑩鏌＄€ｎ偆鈯曢柕鍥у婵偓闁挎稑瀚уΣ鍫ユ⒒閸パ屾█闁哄本鐩、鏇㈠閳藉棙顥ｉ梻浣告憸閸犳挻绻涢埀顒傗偓娈垮枔閸斿秶绮嬮幒鏂哄亾閿濆骸浜為柛娆忔閳规垿鎮欓弶鎴犱桓闂佹寧纰嶉妵鍕疀婵犲啯鐝旈梻鍥ь槹缁绘繃绻濋崒姘闂佺顑冮崹浠嬪蓟閿涘嫪娌柛鎾椻偓婵洨绱撴担铏瑰笡缂佽鐗嗛悾宄邦潨閳ь剟銆侀弮鍫濈闁靛绠戦顖涚節瀵伴攱婢橀埀顒侇殕閹便劑鎮滈挊澶岋紱闂佺粯鍔曢幖顐ょ矆婢舵劖鐓涚€广儱楠搁獮鏍炊閹绢喗鈷戦柟绋挎捣缁犳挻銇勯敂璇茬仯缂侇喖鐗撳畷姗€顢欓悾灞藉妇濠电姷鏁搁崐顖炲礃閳轰焦顏犻梻浣虹帛閸旀洟鏁冮鍕垫綎濠电姵鑹剧壕鍏肩箾閸℃ê鐏╅柣娑栧灲濮婃椽鏌呴悙鑼跺濠⒀屽灣缁辨帞鈧綆鍋勯悘銉╂煟閿濆洦鏆€规洖宕埥澶娾枎閹存繂绠為梻浣筋嚙閸戠晫绱為崱妯碱洸闁绘垹鏅崣鏇熴亜閹烘垵鈧敻宕?flex 闂傚倸鍊搁崐鎼佸磹閹间礁纾归柟闂寸绾惧綊鏌熼梻瀵割槮缁炬儳缍婇弻鐔兼⒒鐎靛壊妲紒鐐劤缂嶅﹪寮婚悢鍏尖拻閻庨潧澹婂Σ顔剧磼閻愵剙鍔ょ紓宥咃躬瀵鎮㈤崗灏栨嫽闁诲酣娼ф竟濠偽ｉ鍓х＜闁绘劦鍓欓崝銈囩磽瀹ュ拑韬€殿喖顭烽幃銏ゅ礂鐏忔牗瀚介梺璇查叄濞佳勭珶婵犲伣锝夘敊閸撗咃紲闂佺粯鍔﹂崜娆撳礉閵堝棛绡€闁逞屽墴閺屽棗顓奸崨顖氬Е婵＄偑鍊栫敮鎺楀磹瑜版帒鍚归柍褜鍓熼弻锝嗘償閵忕姴姣堥梺鍛婄懃閸燁偊鎮惧畡鎵殾闁搞儜灞绢棥闂佽鍑界徊濠氬礉鐎ｎ€兾旈崨顔规嫼闂侀潻瀵岄崢濂稿礉鐎ｎ喗鐓曢柕濞垮劤缁夎櫣鈧娲橀崝娆撳箖濞嗗浚鍟呮い鏃囨閻︽粓姊绘笟鈧褔鎮ч崱妞㈡稑螖閸愵亞鐣堕梺鍦劋閹歌埖绂嶅鍫熺叆闁哄倽娉曟禒銏⑩偓瑙勬尭濡盯鍩€椤掍緡鍟忛柛鐘愁殜閹繝鏁撻悩顔瑰亾娓氣偓瀵噣宕煎┑瀣暪闂備胶绮Λ浣搞€掕ぐ鎺撳仺缂備焦顭囩弧鈧梺姹囧灲濞佳冪摥闂備焦瀵уú蹇涘磹濠靛棛鏆︽い鏍仜缁犵粯銇勯弮鍥т汗闁绘挻鍨垮娲川婵犲啫顦╅梺鎼炲姂娴滃爼骞冮檱缁犳稑鈽夊▎鎴濆箞闂備焦鏋奸弲娑㈠窗濮橆兘鏋旈柡鍐ㄧ墛閻撴盯鏌涢埥鍡楀箻闁告帊鍗抽弻宥囨喆閸曨偆浼岄梺杞扮缁夌懓鐣烽悢纰辨晢闁稿本鑹捐潕婵犵绱曢崑鎴﹀磹瑜斿浠嬪礋椤栨氨顔囬梺瑙勫劶濡嫰鎷戦悢鍏肩叆婵犻潧妫Ο鍫ユ煛娴ｅ憡鍠橀柡宀嬬秮瀵噣宕掑顒€顬嗛梻渚€娼荤徊濂稿础閸愬樊娼栨繛宸簻娴肩娀鏌涢弴銊ュ闁圭兘浜跺娲倻閳哄倹鐝﹂梺鎼炲妺閸楁娊銆佸鑸垫櫜闁糕剝鐟ч惁鍫濃攽椤旂煫顏堝触鐎ｎ喖鐤鹃柨婵嗘噳閺€浠嬫煟濡鍤嬬€规悶鍎甸弻娑㈡偄閸濆嫧鏋呴悗瑙勬礃閸ㄥ潡鐛Ο鍏煎珰闁肩⒈鍓涢弶鎼佹⒒娴ｅ憡鎯堟い锕€鍟块埢鏃堝即閵忊剝娅栧┑鐐村灟閸ㄦ椽鍩涢幋锔藉仭婵炲棗绻愰鈺冪磼閳ь剟宕橀埞澶哥盎闂佸搫娲ゅΛ妤€煤閿曞倹鍋傞柕澶嗘櫆閻撳繘鏌涢锝囩畺妞ゃ儲鐟х槐鎺旀嫚閸欏妫﹂梺鍝勬湰濞茬喎鐣烽悡搴樻斀闁糕檧鏅欑槐鎾翠繆閻愵亜鈧牠寮婚妸鈹у洭鎮界粙鑳憰闂佺粯妫冮ˉ鎾诲汲鐎ｎ喗鐓熸俊銈傚亾闁绘锕畷鏇㈠箻閹颁焦瀵岄梺闈涚墕缁ㄨ偐鑺辨繝姘厱闁绘棃顥撻幗鐘睬庨崶褝韬€规洖銈稿鎾倷閼煎灈鍋撻崹顔规斀閹烘娊宕愰幇鏉跨；闁规儳顕粻楣冩煕韫囨洖甯堕柣蹇撶摠閹便劍绻濋崨顕呬哗缂備緡鍠楅悷銉╁煝鎼淬劌绠氱憸宥嗙珶婢舵劖鈷掑ù锝呮啞鐠愨剝銇勯鐐靛闁哄懎鐖奸幐濠冪珶閳哄绉鐐叉喘瀵墎鎹勯…鎴濇暯闂傚倷娴囬～澶愬磿瀹曞洤顥氭い鎾跺Х閻滃鏌ｉ幇顒夊殶缂佲檧鍋撻梻浣圭湽閸ㄨ棄顭囪閻☆厼鈹戞幊閸婃鎱ㄩ悜瑙ｂ偓锕傚醇閵夈儳鍘洪梺瑙勫礃椤曆呯矆閸緷褰掓晲閸噥浠╅梺鎸庣⊕缁诲啰鎹㈠☉銏犵缁炬儳顑呴ˉ婵嗏攽閻愯尙婀撮柛濠冪箓椤曪絿绮欐惔鎾搭潔濠电偛妫楃粔宕囪姳鐠囧樊娓婚柕鍫濇鐏忛潧鈹戦鑺ュ唉鐎规洏鍨婚埀顒佺⊕閿曗晛鈻撴禒瀣厽闁归偊鍘肩徊濠氭煛閸☆厾绉柡灞剧洴閸╋紕鈧綆鍓涢惁鍫ユ倵鐟欏嫭绀冮柨鏇樺灲閵嗕線寮崼婵嗚€垮銈嗘尵婵鑺遍妷锔剧瘈闁汇垽娼у暩濡炪倧缍€濡嫬宓勯梺鍛婄⊕濞兼瑩宕归崒鐐寸厵闁诡垳澧楅ˉ澶愭煕鐏炶濡块柟鍙夋倐瀵噣宕奸悢铚傜钵婵＄偑鍊栧濠氬煕閸儱瑙﹂悗锝庝憾閻斿棝鎮规潪鎷岊劅闁稿骸鐭傞弻鐔割槹鎼达絽绗＄紓浣虹帛缁嬫帒顭囪箛娑樼鐟滃繗鈪插┑鐘垫暩閸嬫盯骞忛幋鐘茬筏闁秆勵殔閺嬩焦銇勯弬璺ㄦ癁婵℃彃鐗撻弻鏇＄疀閵壯咃紵闂佸憡锕㈡禍璺侯潖濞差亜浼犻柛鏇ㄥ亝濞堟煡姊虹憴鍕€愮紒鐘崇墵楠炲啯銈ｉ崘鈺佷缓缂佸墽澧楅敋濞存粓绠栭幃宄扳枎韫囨搩浠剧紓浣插亾闁告劦浜炵壕鍏笺亜閺冨洤浜归柣鎺撴倐閺屻劌鈹戦崼婵呯捕闂佸疇顫夐崹褰掑焵椤掑﹦绉甸柛瀣閳绘挸鈹戠€ｎ偀鎷婚梺绋挎湰濮樸劍鏅跺☉姘辩＜閻庯綆浜炴晶锔锯偓瑙勬礃閸ㄥ潡鐛Ο鍏煎珰闁哄被鍎遍弫褰掓⒒娴ｅ憡鎯堟繛灞傚姂瀹曨垶宕稿Δ鈧粻顖炴煕濠靛棗顏存繛鎾愁煼閺屾洟宕煎┑鍥舵闂佺鍐胯含闁哄本绋撻埀顒婄秵閸嬪懐浜搁悽鐢电＜閺夊牄鍔岀粭姘扁偓鍨緲鐎氼喗绂掗敃鍌涘€锋い鎺嶈兌濡叉姊婚崒娆愮グ妞ゆ洘鐗犲畷浼村箳濡も偓閻掑灚銇勯幒宥囧妽闁诲繗椴告穱濠囧箵閹烘柨鈪甸梺鍝勬湰濞叉繄绮诲☉娆戠闁诡垎鍌氼棜闂備礁鎼崐鍫曞磿鏉堛劎顩插Δ锝呭暞閻撶喖鏌曡箛鏇炐ｉ柛鐔哄仱閺岋綁骞橀崡鐐插缂備胶绮换鍫澪涢崘銊㈡婵炲棙蓱閿熴儵姊绘担鍛婂暈闁搞劑娼ч敃銏℃綇閳哄偆娼熼梺鍦劋椤ㄥ懏鍎梻渚€娼ч悧鍡椕洪妸鈺傚亗闁瑰墽绮崐鍨箾閸繄浠㈡繛鍛耿閺屾稓鈧綆浜峰銉╂煟閿濆鏁辩紒铏规櫕缁瑧鎷犳穱鍗炲闁哄被鍔戝顕€宕堕懜鐢电Х闂佽瀛╅懝楣冨Χ缁嬫娼栫紓浣股戞刊鎾煕濞戞﹫宸ラ柡鍡楃墢缁辨挻鎷呯粵瀣闂佺锕ら…鐑藉春閳ь剚銇勯幒宥囶槮闁搞値鍓熼弻娑㈡晲韫囨洜袦濡ょ姷鍋涢崯顐︼綖濠婂牆鐒垫い鎺戝閽冪喖鏌涢埄鍐炬闁告艾顑夐弻娑㈠焺閸愵亝鍣уΔ鐘靛仜閻楁挸顫忕紒妯诲闁惧繒鎳撶粭锟犳⒑閹稿孩鐨戦柣銉簽缁辨帡濮€閻樿尙顔戦梻浣告惈閹冲酣鎮ラ悡搴ｆ殾鐟滅増甯╅弫鍐┿亜閹板墎绉甸柛鐔风Ч濮婄粯鎷呴搹鐟扮闂佸憡姊归悧鐐哄Φ閹版澘绀冩い鏂垮悑鏉堝牆鈹戦悙鍙夘棡闁告梹鍨剁粋宥咁煥閸曗晙绨婚梺瑙勫劤椤曨參鎯屾繝鍌楁斀妞ゆ梻鍘ч埀顒€顭烽崺鈧い鎺戝枤濞兼劖绻涢崣澶涜€块柡浣稿暣婵偓闁靛牆鎳愰悾鍝勨攽閻愬弶顥為柟灏栨櫊瀵偊宕卞☉娆戝帗閻熸粍绮撳畷婊冣槈濮橆収娼熼梺瑙勫礃椤曆呯不閼姐倗纾藉ù锝夘€囧璺虹缂備焦顭囩粻楣冨级閸繂鈷旂紒澶樺墯缁绘盯宕崘顏喰滄繝纰樷偓宕囨憼缂佺粯绻堝畷鍫曞Ω瑜嶉獮鍫ユ⒒娴ｇ瓔娼愰柛搴㈠▕椤㈡岸顢橀悩鍏哥瑝闂佺粯鍔楅崕銈夋偂閸愵喗鐓忓鑸得悘锝夋煟閿濆洦鏆╅柍褜鍓濋～澶娒洪弽顓熷亯濠靛倹鎮堕埀顑跨铻栭柛娑卞幘閸旓箑顪冮妶鍡楀潑闁稿鎹囧顐﹀醇閵夛妇鍘搁柣蹇曞仩椤曆囧礉濠婂牊鐓熼柟鎯у船閸旓箓鏌″畝瀣瘈鐎规洖鐖奸崺鈩冩媴妞嬪孩宕熼梻鍌欑窔閳ь剛鍋涢懟顖涙櫠椤斿墽纾界€广儱鎷戦煬顒傗偓瑙勬礀閹碱偊鍩ユ径鎰潊闁绘ɑ顔栭崬娲⒒娴ｅ憡璐￠柛瀣ㄥ姂瀹曟繂鐣濋埀顒傛閻愬绡€闁搞儜鍕偓顒勬⒑閸︻厼顣兼繝銏∶蹇撯攽閸ャ儰绨婚梺鍝勫€搁悘婵嬪箖閹寸偟绠鹃柛顐ゅ櫐閼版寧鎱ㄦ繝鍕笡闁瑰嘲鎳愮划鐢碘偓锝庝簼閻ｄ即姊绘担瑙勫仩闁告柨顑夊畷锟犲箮閽樺鐣洪悷婊勬閻涱喖螣閸忕厧鐝伴梺鑹板閸╂牠骞夋导瀛樷拻濞达綀娅ｇ敮娑欎繆椤愩垹鏆ｉ挊鐔兼煙閹规劦鍤欐慨瑙勭叀閹鏁愭惔鈩冪亶闂佹娊鏀遍崹鍫曞Φ閸曨垰绠婚柛妤冨仜椤姊烘导娆戠М濞存粌鐖煎璇测槈閵忕姷顔掗悗瑙勬礀濞层倝鎮￠悢鍏尖拺閻犲洠鈧櫕鐏嶅銈冨妼閻楁捇鐛径鎰妞ゆ棁鍋愰ˇ鏉款渻閵堝棗绗掗柛瀣鍗遍柟娈垮枤绾句粙鏌涚仦鍓ф噮閻犳劒鍗抽弻娑㈡偐閹颁焦鐤佸Δ鐘靛仦閸ㄥ灝鐣烽崼鏇ㄦ晢闁稿本姘ㄩ妶锕傛⒒娴ｅ憡鍟為柛鏃撶畵瀹曚即寮介銊х◤闂佸憡绋戦悺銊╂偂韫囨稒鐓曟い鎰剁悼缁犳牗銇勯妷锔剧煀闂囧绻濇繝鍌氼伌婵炲牊绮撻弻鈥崇暆閳ь剟宕伴弽顓炵疇婵犻潧顑嗛崑瀣煕椤愶絿绠栭梺娆惧幘缁辨捇宕掑▎鎴濆閻熸粍婢橀崯顐︹€﹂崶顒€鐏抽柟棰佺濞堛劑姊洪悷鏉款暢闁烩剝妫冨顐﹀礃椤旂晫鍙嗗┑鐘绘涧濡瑥顔忓┑瀣厽闁挎洍鍋撻柣妤€妫濋崺鐐哄箣閿旇棄鈧兘鏌ょ喊鍗炲妞わ絾妞藉铏规嫚閼碱剛顔夌紓浣筋嚙閻楀棝顢氶敐澶婄濞达絿鎳撴禍婊堟⒑缁嬭法绠洪柛瀣姍瀹曘垽顢旈崼鐔叉嫼闂佺鍋愰崑娑㈠礉濮椻偓閺屾盯寮崸妤娾偓妤呮偂閵堝鍊甸柣銏㈡暩閵嗗﹪鏌涚€ｎ偅灏甸柟鍙夋尦瀹曠喖顢楅崒銈喰為梻鍌欑劍閹爼宕濈仦绛嬬劷闁跨喓濮甸崑妯汇亜閺傛寧顫嶉柣鏂垮悑閸ゅ啴鏌嶉崫鍕灕缂佸崬寮剁换婵堝枈濡椿娼戦梺鎼炲妽婵炲﹤鐣烽姀锝庢▌闂佺粯渚楅崰鏍敇婵傜骞㈤柡鍥╁Х閻ｉ箖姊绘担铏瑰笡闁告棑闄勭粋宥咁煥閸繄鍔﹀銈嗗笂閼宠埖鏅堕鍛簻妞ゆ劑鍨荤粻鑼磼缂佹绠撴い顐ｇ箞椤㈡宕掑☉姘及婵犵绱曢崑鎴﹀磹閺嶎厼绀夌憸蹇曞垝婵犳艾绠ｉ柣妯哄悁缁楀姊虹紒姗嗙劷缂侇噮鍨堕幃锟犲即閵忥紕鍘繝銏ｅ煐閿氶柡瀣☉椤儻顧侀柛銊ョ埣瀵鏁愭径濠勵啋闁诲酣娼ч幉锟犲闯娴煎瓨鈷戦柛婵嗗濞笺倝鏌涢埄鍐噮闁哄鎮傚娲箰鎼达絿鐣甸梺鐟板暱缁夊爼鎳炴潏銊ь浄閻庯綆鍋€閹峰搫鈹戦悙璺鸿敿妞ゆ泦鍥╁祦闁哄稁鍘介悡銉╂煛閸ャ儱濡洪梺顓у灣閳ь剚顔栭崰娑㈩敋瑜旈、妯荤附缁嬭法鍊為梺鍐叉惈閸犳稓妲愰崣澶岀瘈缁剧増蓱椤﹪鏌涢妸褎鏆い銏′亢椤︽潙顭跨憴鍕鐎规洘锕㈠畷锝夊磼濞戞瑯妫冮梺璇″枓閺呯姴螞閸愩劉妲堟俊銈勭婵即姊婚崒娆戭槮闁规祴鈧剚娼栫憸鐗堝笚閸嬪鏌ｅΟ鍨惞鐎规挷绶氶弻娑㈠焺閸愵亖妲堢紓渚囧亜缁夊綊寮诲☉銏╂晝妞ゆ劦婢€缁ㄥジ姊洪崫鍕櫝闁哄懏绻勫Σ鎰板箻鐎涙ê顎撻梺闈╁瘜閸樼危閸繍娓婚柕鍫濇閻忋儲淇婇锝囩畾婵☆偁鍨虹换婵嬪閿濆懐鍘梺鍛婃⒐閻楃娀宕哄☉銏犵婵°倓鑳堕崢閬嶆煟韫囨洖浠︾€规洘蓱缁旂喎顫滈埀顒勫蓟瀹ュ牜妾ㄩ梺鍛婃尰瀹€鎼佺嵁閸愵喖纾兼慨妯块哺濞堥箖姊洪崷顓烆暭婵犮垺顭囩划濠氭偡閹冲﹤缍婇弫鎰板川椤旇棄鏋戦梻浣瑰缁嬫帡鎮烽埡鍛畺婵°倕鎳忛崑锟犳煛婢跺鍎ュù鐓庡暣濮婅櫣绮欏▎鎯у壈闂佹寧娲忛崐婵囦繆閹绢喖绠抽柟鎯у閻﹀牆鈹戦鏂や緵闁告﹢绠栧畷銏ゆ偨閸涘ň鎷虹紓鍌欑劍閿氶柣蹇ョ畵閹锋垿鏌嗗鍡欏帗闂備礁鐏濋鍛叏閸儲鐓忛柛銉戝喚浼冨銈冨灪濞茬喖寮幇鏉垮耿婵炲棙蓱琚ㄩ梻鍌氬€风欢姘焽瑜嶇叅闁靛牆娲犻崑鎾愁潩椤撶喓鍑″銈嗘穿缂嶄線銆佸Δ鍛妞ゆ劑鍨婚埀顒夊幖椤啴濡堕崱姗嗘⒖濡炪値鍋勯ˇ閬嶅焵椤掆偓閻忔岸鎮ч弴銏犵厴闁硅揪闄勯崐鐑芥煛婢跺鐏╁ù鐘虫倐濮婃椽宕烽褏鍔搁梺纭呭Г缁酣宕氶幒妤€绫嶉柛銉ｅ劙濮规姊洪崷顓炲妺闁搞劌銈搁獮妤呭即閵忊檧鎷虹紓鍌欑劍钃遍柣鎾卞劦閺岀喓鎷犺绾捐法绱掓潏鈺佷槐鐎规洖鐖奸垾鏍敆娴ｈ妫冮梺杞扮劍閸旀瑥鐣烽妸鈺婃晣闁绘柨澹婇崬鐟扳攽閿涘嫬浜奸柛濠冩礃椤ㄣ儵宕妷褏鐓嬮梺鑽ゅ枛閸嬪﹤顭囬弽顓熺叄闊洦鎸荤拹锟犳煟椤撶喓鎳勭紒缁樼洴瀹曞崬螣閸濆嫬袘闂備礁鎲￠幐璇差熆濮椻偓閳ユ棃宕橀鍢壯囩叓閸ャ劍灏垫俊璇х秮濮婃椽骞栭悙鎻掝瀳闂佺粯鐗滈崢褔鎮惧畡鎳婃椽顢旈崨顓涘亾閻戣姤鐓曟繝闈涙椤忣偅銇勯幘瀛樸仢婵﹥妞介獮鎰償閵忣澁绱╅梻浣侯焾椤戝棝骞愭ィ鍐╁剦妞ゅ繐鐗嗙粻姘辨喐瀹ュ绠栭柟瀵稿Х绾捐偐绱撴担璇＄劷缂佺姵鐗滅槐鎺旂磼濡偐鐤勯悗瑙勬礃鐢帡鍩ユ径濞炬瀻闊洦绋掗敍妤呮⒒閸屾艾鈧绮堟笟鈧獮澶愬灳閹颁焦缍庨悷婊呭鐢帞绮婚弽顓熺厱閻忕偞鍎抽崵顒佺箾閸忚偐澧紒缁樼☉椤斿繘顢欓懡銈呭毈闂佽娴烽弫鍛婃叏閹绢喒鈧妇鎹勯妸锕€纾梺缁樿壘閻°劑寮幆褉鏀介柣鎰皺婢ф洟鏌ｉ弽顐㈠付妞ゎ偄绻愮叅妞ゅ繐瀚槐鍫曟⒑闂堟侗妲堕柛搴㈢洴閺佹劖寰勭€ｎ剙骞堥梻浣告惈閸熺娀宕戦幘娣簻闁靛鍎婚煬顒勬煟濞戝崬娅嶆鐐差儔閺佸啴鍩€椤掑嫸缍栭柛娑樼摠閻撶喐鎱ㄥΔ鈧Λ妤佺濠靛洢浜滄い鎰╁灮鏁堝┑顔硷攻濡炶棄螞閸愩劉妲堟慨姗€纭搁崬鍝勨攽閻樻剚鍟忛柛鐘冲哺瀹曟顫滈埀顒勫Υ娴ｈ倽鐔哥附閼恒儲銇濇い銏℃瀹曘劑顢旈崨顓т紪缂傚倸鍊搁崐鎼佸磹閻戣姤鍊块柨鏇炲€归弲顏堟⒒娴ｇ瓔鍤欑紒璇茬墦瀹曟洟鎳犻浣稿簥濠电偞鍨剁喊宥団偓姘皑閹叉瓕绠涘☉妯肩暫闂佺绻楅崑鎰不妤ｅ啯鐓曢柍鈺佸暙婵洭鏌ｈ箛鎾崇骇濞ｅ洤锕、鏇㈠閻樿櫕顔勯梻浣哥枃濡嫰藝閻㈠摜宓侀柟鐑橆殔缁犲鎮楀☉娅虫垹娆㈤锔解拻闁稿本鑹鹃埀顒傚厴閹虫宕滄担绋跨亰濡炪倖鐗滈崑娑氱矆婢跺绻嗘い鏍仦閿涚喖鏌ｉ幒鎴敾缂佺粯鐩畷鍗炍旈崟闈涘Τ闂備礁婀遍崕銈夈€冮崱娑樼９闁绘垼濮ら悡鐔兼煙鐎电鍓遍柣鎺嶇矙閺屾稑螣缂佹ê鈧劖鎱ㄦ繝鍐┿仢鐎规洏鍔嶇换婵囨媴閾忓湱鐣抽梻鍌欑劍閹爼宕濈€ｎ喖纭€闁规儼妫勯弰銉╂煏韫囧鈧洟鏌嬮崶顒佺厓闁搞劍绋掑▍鍛瑰鍛壕缂佺粯鐩畷鐓庘攽閸粏妾搁梻浣告惈椤戝棛绮欓幒妤€桅闁告洦鍨奸弫鍥煟濡绲绘鐐差儔閹鈻撻崹顔界彯闂佺顑呴敃顏堟偘椤曗偓瀹曞爼顢楁径瀣珝闂備胶绮崝妤呭极閹间焦鍋樻い鏂跨毞閺€浠嬫煟濡櫣浠涢柡鍡忔櫅閳规垿顢欑喊鍗炴闂侀€炲苯澧慨妯稿姂瀹曟螣閾忚娈惧銈嗙墬婢规洟宕戦幘缁樻櫜閹肩补鍓濋悘宥夋⒑缂佹ɑ灏甸柛鐘崇墵閻涱噣寮介‖銉ラ叄椤㈡鍩€椤掑嫬鐒垫い鎴炲劤閳ь剚娲熼垾锕傚炊椤掆偓缁犳稒銇勯幘璺盒ユい鏃€娲熷娲川婵犲嫭鍣у銈忕畳妞存悂寮查崼鏇ㄦ晜闁割偆鍠庢禍妤呮⒑闂堟稓澧曟い锔垮嵆閹ょ疀濞戞瑧鍘卞銈嗗姧缁茶法绮婚妷锔跨箚闁告瑥顦伴崐鎰版煛鐏炲墽鈽夋い顐ｇ箞楠炲洦鎷呴崷顓犘ラ梻鍌欑窔濞佳兠洪妶鍥ｅ亾濮橆偄宓嗛柣娑卞櫍楠炴帒螖閳ь剛绮婚敐鍡欑瘈闂傚牊绋戦弳娆徝瑰鍫㈢暫闁哄被鍊栭幈銊╁箛椤戣棄浜鹃柡鍥ｆ嚍婢跺娼╅柤鍝ユ暩閸欏啫鈹戦埥鍡楃仧閻犫偓閿曗偓铻為柨鏃傚亾閸犳劙鏌ｅΔ鈧悧鍡欑箔濮樿埖鐓涢柛娑卞枛缁茬粯銇勯鈩冪《闁圭懓瀚粭鐔碱敍濮橆剙顥庨梻鍌氬€烽悞锕傤敄濞嗘挸鍌ㄩ柣锝呮湰瀹曞弶绻濋棃娑氬闁哄鐗婃穱濠囶敍濮橆剚些婵炲瓨绮撶粻鏍蓟瑜戠粻娑㈡晲閸涱剛鐩庡┑鐐差嚟婵敻骞愰崘宸綎婵炲樊浜滄导鐘绘煕閺囥劌浜芥俊鑼暬濮婃椽宕ㄦ繝鍐ㄩ瀺缂備浇顕ч悧鎾绘偘椤旇法鐤€婵炴垶锚缁愭稑顪冮妶鍡欏缂侇喗鎹囬崺鐐剁疀濞戞瑧鍘介柟鍏兼儗閸ㄥ磭绮旈棃娴㈢懓顭ㄩ崟顓犵杽濡炪們鍨洪悷鈺佺暦閻旂⒈鏁勯悹鎭掑妿閻ｉ箖姊绘担铏瑰笡闁告棑闄勭粋宥咁煥閸繄鍔﹀銈嗗灦閸庢娊鍩€椤掍胶绠撻柣锝囧厴楠炲鏁冮埀顒傜矆鐎ｎ偁浜滈柟鎹愭硾閺嬪酣骞栭弶鎴含婵﹪缂氶妵鎰板箳閹存粌鏋堥梻浣告憸婵敻鎮ч弴銏╂晪闁挎繂顦惌妤€顭跨捄渚Ш缂佺姵宀稿铏圭磼濡搫袝婵炲瓨绮嶇划鎾诲春閳ь剚銇勯幒宥囧妽缂佲偓閸儲鐓欐鐐茬仢閻忓弶顨ラ悙鍙夊枠妞ゃ垺鐟╅幃閿嬶紣娴ｅ壊妫滃┑鐘愁問閸犳鏁冮姀鐘栨稓鎹勯妸銊バ￠梺鍏间航閸庢壆鎹㈤崱娑欑厱婵炲棗娴氬Σ绋库攽椤旇偐肖闁逞屽墲椤煤閺嶎厼围缂佸顑欓崵鏇㈡煙缂併垹鏋熼柛瀣閺屾稑鈻庤箛锝喰﹀銈呯箰缂嶅﹤顫忔繝姘＜婵炲棙鍩堝Σ顕€姊虹涵鍜佸殝缂佽鲸娲滈崚鎺戔枎閹惧磭顓洪梺鎸庢婵倕鈻嶉崶顒佲拺闂傚牊渚楀褏绱掗悩鍐茬仼婵炲棎鍨介幃娆撴倻濡厧骞堥梻浣告惈濞层垽宕濆畝鍕€堕柨鐔哄У閻撶喖鏌熼幆褏鎽犵紒鈧€ｎ喗鐓涚€光偓閳ь剟宕伴弽顓犲祦闁糕剝鍑瑰銊╂⒑閹肩偛鈧宕伴弽顓炶摕闁绘梻鍘х粈鍐煙缂佹ê绗氭繛鍫濐煼濮婃椽宕崟顔碱伃缂備礁顦晶搴∥ｉ幇鏉跨闁瑰啿纾崰鎾诲箯閻樼粯鍤戞い鎺戭槹濞堝綊姊婚崒姘偓宄邦渻閹烘梹顫曟い鏃€鍎崇欢銈夋煕閹炬瀚惔濠囨⒑閸撴彃浜濈紒璇插瀵娊鏁冮崒娑氬幗闂佸搫鍟崐鐢稿箯閿熺姵鐓涘ù锝囶焾椤忣參鏌＄仦璇测偓婵嬬嵁娓氣偓楠炴帡骞嬪┑鍡╂經濠碉紕鍋戦崐鏇犳崲閹邦剨鑰块弶鍫氭櫆椤洟鏌熼幑鎰靛殭缁炬儳鍚嬮幈銊ヮ潨閸℃骞嬮梺绋款儐閹稿藝閻楀牊鍎熼柕蹇婃櫅娴犳椽姊绘担鑺ョ《闁哥姵鎸婚幈銊╁箻椤旂厧鐎梺绋跨灱閸嬬偤鎮￠弴鐔剁箚闁靛牆鎳庨弳鏇犵磼鏉堛劌鈻曢柡灞剧☉閳规垿宕卞Δ鍐ㄥ嚑闂備胶绮濠氬磿閵堝纾绘慨妞诲亾闁哄苯绉归崺鈩冩媴閸涘﹥顔嶉梻渚€鈧偛鑻晶顖涗繆閻愯埖顥夋い顐㈢箻閹煎綊鎮烽弶娆惧殭闂備礁鎼ú銊╁磻濞戙垹鐓曞璺虹灱绾捐棄霉閿濆懎顥忛柛搴㈠姍閹粙顢涢妶鍥╃槇濡ょ姷鍋涢崯鎾极閹剧粯鍋愰柛鎰紦缁ㄥ姊婚崒姘偓鐢稿磻閹剧粯鐓欓梺顓ㄧ畱閺嬨倝鏌ｉ敐澶岀暫婵﹦绮粭鐔煎焵椤掆偓椤洩顦归柟顔ㄥ洤骞㈡繛鍡楄嫰娴滅偓鎱ㄥΟ鐓庡付婵炲懎绉堕埀顒冾潐濞叉鎹㈤崒鐑嗘晣濠靛倻顭堥悙濠囨煃閸濆嫬鏋︾紒杈ㄧ叀濮婄粯绗熼埀顒勫焵椤掑倸浠滈柤娲诲灡閺呰埖瀵肩€涙鍘撻悷婊勭矒瀹曟粓濡歌缁€濠囨煕閳╁啰鈽夌紒鎰殕娣囧﹪濡堕崨顔兼闂佺顑呴崐鍧楀蓟濞戙垹绠涢梻鍫熺⊕閻忓秹姊虹紒妯诲碍缂佺粯鍔欓垾锕傚锤濡や礁娈濋悗鐢靛椤ㄥ繑绂嶉鍫濈畺婵せ鍋撻柡浣瑰姈瀵板嫮鈧綆鍓欓獮妤呮⒒娴ｇ懓顕滅紒璇插€哥叅闁挎洖鍊稿Ч鏌ユ煃閸濆嫭鍣洪柣鎾冲暟閹茬顭ㄩ崼婵堫槶濠电娀娼ч鎴犵礊閺嵮岀唵閻犻缚銆€婵洦绻涘顔荤盎闁告劏鍋撴俊鐐€栭幐楣冨窗鎼淬垻顩叉い鏍ㄧ〒缁♀偓闂傚倸鐗婄粙鎴﹀焵椤掆偓缂嶅﹪鐛崘顔奸唶闁哄洨鍋熼崝锕€顪冮妶鍡楃伇婵炲娲滅划锝夊籍閸屾浜炬繛鍫濈仢濞呮﹢鏌涢敐蹇曞埌闁伙絿鍏橀幃鈩冩償濡粯鏉搁梻浣虹《閸撴繈宕洪崘顔肩；闁规崘顕ч崹鍌涖亜閺冨浂娼愰柡鍌楀亾闂傚倷鑳剁划顖炲礉閺囩儐鍤曢柛顐ｆ硻婢舵劖鍊烽柣鎴烆焽閸橀亶姊洪崫鍕殜闁稿鎹囬弻锝呂旀担铏圭厐闂佸疇顕ч柊锝嗘叏閳ь剟鏌曢崼婵嗩劉闁哄懏绻堝娲箰鎼淬埄姊块悶姘懇閺岀喎鐣￠柇锔惧悑濠殿喖锕ㄥ▍锝囧垝濞嗘挸绠伴幖娣灪鐎氭娊姊绘担钘夊惞闁哥喐鐟╁畷鑸垫媴閸涘﹤鏋犻梺杞扮閸熸潙鐣烽幒鎴旀婵﹩鍓欑粻銉х磽閸屾瑨鍏岄柛瀣尭椤灝螣閾忚娈惧銈嗗笂閼冲爼銆呴崣澶岀瘈濠电姴鍊绘晶娑㈡煕鐎ｎ亜鈧潡寮婚弴銏犻唶婵犲灚鍔栨晥闂備胶绮幐鍝ユ崲閹版澘鐓橀柟杈鹃檮閸婄兘姊婚崼鐔衡棩濠㈣娲栭埞鎴︽倷閸欏娅ｉ梺纭呮珪閸旀危閹版澘绠虫俊銈傚亾缂佺姵绋掗妵鍕箻濡も偓鐎氼噣寮剁憴鍕箚闁靛牆娲ゅ暩闂佺顑囬崑銈夊箖瑜斿鎾灳瀹曞洤鈧帒鈹戦敍鍕杭闁稿﹥鐗曢蹇旂節濮橆剛锛涢梺鍦亾閺嬪ジ寮ㄦ禒瀣厓闁靛／鍐х紦闂佺顑冮崹浠嬪蓟閿涘嫪娌柛鎾楀嫬鍨辨俊銈囧Х閸嬫盯顢栨径鎰畺闁宠桨鎬ラ崷顓涘亾閿濆骸浜為柍褜鍏涢崡鍐差潖缂佹ɑ濯撮柛娑橈攻閸庢捇姊洪崫鍕⒈闁告挻绋撻崚鎺戔枎閹惧磭顓洪梺鎸庢濡嫭绂掗悡搴樻斀闁绘绮☉褎銇勯幋婵囧殗闁诡喚鍋ゅ畷褰掝敃閻樿京鐩庨梻浣告贡閸庛倝宕归悽鍓叉晜闁冲搫鍟板Λ顖炴煙椤栧棗鐬奸崥瀣⒑閸濆嫮鐒跨紓宥勭窔閻涱噣宕堕澶嬫櫌婵炶揪绲块幊鎾诲礈閻㈠憡鈷掑ù锝堟鐢盯鏌熷宀婂殭閻撱倝鏌ｉ弮鍌氬付闁藉啰鍠栭弻锝夊棘閹稿骸鏆堢紓鍌氱Т濞层倛鐏冮梺鎸庣箓閹冲酣寮抽悙娣簻閹艰揪绱曟晥濠殿喖锕ㄥ▍锝囨閹烘嚦鐔烘嫚閺屻儳鈧儤绻濋悽闈涗粶鐎殿喖鐖奸垾锕傚炊椤掆偓缁犳煡鏌曡箛鏇炐涙俊鎻掔墦閺屾洝绠涢弴鐐愩儲銇勯幘瀛樸仢婵﹨娅ｇ槐鎺懳熼搹閫涙樊婵犵數鍋涢惇浼村磹濠靛棛鏆﹂柨婵嗩槸閸楁娊鏌曡箛濠冾€嗛柟閿嬫そ閺岋綁鎮欑€电硶鏋旈梺閫炲苯澧柛妯荤墬缁旂喖寮撮姀鈾€鎷洪梺鐓庮潟閸婃洖鐡繝鐢靛仜閻即宕愰弴锛勪航濠电姷鏁告慨鏉懨洪敃鍌氱；闁告洦鍨遍悡鏇㈡煃閳轰礁鏆熼柍顖涙礋閺屾稓鈧絽澧庣粔顕€鏌＄仦鍓р槈闁宠鍨垮畷鍗炍旀繝浣烘／闂傚倷娴囬鏍垂娴煎瓨鍋嬪┑鐘叉搐妗呴梺鍛婃处閸犳岸鎮块埀顒勬⒑閹稿海绠撻柟鍐叉捣閻氭儳顓兼径瀣ф嫼闂佸憡绻傜€氼噣鎮炵捄銊х＜閺夊牄鍔嶇粈鍐磼閸屾稑娴柡浣稿暣瀹曟帒顫濇鏍ㄐら梺鑽ゅ枑缁矂藝椤栨艾绁梻浣稿閸嬩線宕曢弻銉﹀亗闁挎繂鎮胯ぐ鎺戠闁兼祴鏅滈崳顔剧磽娴ｅ壊妯堥柛锝忕秮瀵鍨惧畷鍥ㄦ畷闂侀€炲苯澧寸€规洑鍗冲浠嬵敇濠ф儳浜惧ù锝呭濞笺劑鏌嶈閸撶喖鐛崘顔碱潊闁宠棄妫欐晥闂佺澹堥幓顏嗗緤妤ｅ啫闂い鏍ㄧ〒缁♀偓闂佹眹鍨藉褎绂掑鍕╀簻闁哄洢鍔岄獮妤呮煕閹烘埊韬い銏★耿婵偓闁绘绮敍妤呮⒒娴ｇ懓顕滅紒璇插€块獮蹇曗偓锝庝憾閻?*/}
    <div className="flex h-screen bg-[#EAF1FB] overflow-hidden">
      
      {/* 婵犵數濮烽弫鍛婃叏閻戣棄鏋侀柛娑橈攻閸欏繘鏌ｉ幋锝嗩棄闁哄绶氶弻娑樷槈濮楀牊鏁鹃梺鍛婄懃缁绘﹢寮婚敐澶婄闁挎繂妫Λ鍕⒑閸濆嫷鍎庣紒鑸靛哺瀵鈽夊Ο閿嬵潔濠殿喗顨呴悧濠囧极妤ｅ啯鈷戦柛娑橈功閹冲啰绱掔紒姗堣€跨€殿喖顭烽弫鎰緞婵犲嫷鍚呴梻浣瑰缁诲倸螞椤撶倣娑㈠礋椤栨稈鎷洪梺鍛婄箓鐎氱兘宕曟惔锝囩＜闁兼悂娼ч崫铏光偓娈垮枦椤曆囧煡婢跺á鐔兼煥鐎ｅ灚缍屽┑鐘愁問閸犳銆冮崨瀛樺亱濠电姴娲ら弸浣肝旈敐鍛殲闁抽攱鍨块弻娑樷槈濮楀牆濮涢梺鐟板暱閸熸壆妲愰幒鏃傜＜婵鐗愰埀顒冩硶閳ь剚顔栭崰鏍€﹂悜钘夋瀬闁归偊鍘肩欢鐐测攽閻樻彃顏撮柛姘嚇濮婄粯鎷呴悷閭﹀殝缂備浇顕ч崐姝岀亱濡炪倖鎸鹃崐锝呪槈閵忕姷顦板銈嗙墬缁嬪牓骞忓ú顏呪拺闁告稑锕︾粻鎾绘倵濮樺崬鍘寸€规洘娲橀幆鏃堟晲閸モ晪绱查梻浣稿悑閹倸顭囪瀹曨偊鎼归崗澶婁壕婵炲牆鐏濋弸娑欍亜椤撶姴鍘存鐐插暣婵偓闁靛牆鎳愰ˇ褔鏌ｈ箛鎾剁闁绘顨堥埀顒佺煯缁瑥顫忛搹瑙勫珰闁哄被鍎卞鏉库攽閻愭澘灏冮柛鏇ㄥ幘瑜扮偓绻濋悽闈浶㈠ù纭风秮閺佹劖寰勫Ο缁樻珦闂備礁鎲￠幐鍡涘椽閸愵亜绨ラ梻鍌氬€烽懗鍓佸垝椤栫偛绀夐柨鏇炲€哥粈鍫熺箾閸℃ɑ灏紒鈧径鎰厪闁割偅绻冮ˉ鎾趁瑰鍕煁闁靛洤瀚伴獮妯兼崉閻╂帇鍨介弻娑樜熸笟顖氭闂侀€炲苯澧い鏃€鐗犲畷浼村冀椤撴稈鍋撻敃鍌涘€婚柦妯侯槹閻庮剟姊鸿ぐ鎺戜喊闁告鍋愬▎銏ゆ倷濞村鏂€闂佺粯蓱瑜板啴顢旈锔界厸濠㈣泛锕ラ崯鐐睬庨崶褝韬柟顔界懇椤㈡棃宕熼妸銉ゅ闂佸搫绋侀崑鍛村汲濠婂啠鏀介柣妯哄级婢跺嫰鏌涙繝鍌涘仴闁哄被鍔戝鎾倷濞村浜鹃柛婵勫劚椤ユ岸鏌涜椤ㄥ棝鎮″▎鎾寸厵妞ゆ牕妫楅崰姘跺汲閵忋垻纾奸柣鎰靛墮缁€鍐╀繆椤愩垹顏繝鈧笟鈧娲箰鎼达絿鐣甸梺鐟板暱缁绘﹢鐛崱娑橀唶闁靛鍎遍崬銊╂⒑閺傘儲娅呴柛鐔稿瀵囧焵椤掑嫭鈷戦梻鍫熺〒缁犵偤鏌涢妸锔姐仢鐎规洜鏁婚崺鈧い鎺嗗亾闁宠鍨块崺銉╁幢濡炲墽鍑圭紓鍌欑椤戝棝宕归棃娑氭殼闁告洦鍨遍埛鎴︽煕閿旇骞栨い锝呭悑缁绘繈濮€閳藉棛鍔风紓渚囧枛椤兘鐛惔銊﹀殟闁靛／鍐ㄧ闂傚倷鑳堕…鍫ュ嫉椤掑倸鏋堢€广儱顦粻姘舵煕椤愶絿璐╅柣鐔煎亰閻撱儵鏌涢鐘茬伄闁哄棭鍋婂娲传閸曨噮娼堕梺鍛婃煥閻倿宕洪悙鍝勭闁挎洍鍋撴鐐灪缁绘盯骞嬮悙宸殺闂佺顑嗛幐姝岀亙闂侀€炲苯澧存繝鈧担绯曟斀闁绘ɑ澧犻崼銉ョ；闁规儳澧庣壕鍏笺亜閺冨倹娅曢柟鍐叉川閳ь剚顔栭崰娑㈩敋瑜旈崺銉﹀緞婵炵偓鐎婚梺褰掑亰閸撴瑦淇婇搹顐ょ瘈闁汇垽娼ф禒锕傛煕閵娿儳鍩ｉ柡浣割儐缁绘繂鈻撻崹顔界彲缂備胶濮甸幐鎼侊綖韫囨拋娲敂閸曨亞鐐婇梻浣告啞濞诧箓宕滃璺虹闂侇剙绉甸埛鎴︽煟閹存梹娅嗘繛鍛崌閺屾盯濡搁妸鈺佹懙缂備礁鐭佹ご鍝ユ崲濠靛鐐婄憸鏃堝船閸洘鈷戦柛婵嗗瀹告繈鏌涚€ｎ偆娲撮柟铏崌瀹曞綊顢欑憴鍕澑闂備礁鐤囧Λ鍕涘Δ鍛€堕柨婵嗩槹閻撳啰鈧懓瀚竟鍡樻櫠閺囥垹纭€閺夊牃鏅滈崰鎰版煟濡も偓閻楀棛绮鑸电厓闂佸灝顑呯粭鎺楁婢舵劖鐓ユ繝闈涙閸ｆ椽鏌涢悢鍝勪槐闁哄瞼鍠栭、娑橆潩閸楃偐鍙洪梻浣告惈閻鎹㈠┑鍡欐殾濠靛倸澹婇弫鍐煏韫囨洖袥闁瑰鍋婂缁樻媴缁涘娈愰梺鎼炲妽婢瑰棝鍩€椤掍胶鐓柛妤佸▕婵″瓨鎷呯化鏇燁潔闂侀潧绻嗛埀顒佹灱閸嬫捇鏌ㄧ€ｃ劋绨婚棅顐㈡搐濞寸兘藝閿曗偓闇夋繝濠傚閸斻倝鏌曢崱妯虹瑨妞ゎ偅绻堥弫鎰板川椤掆偓椤ユ岸姊虹拠鎻掝劉妞ゆ梹鐗犲畷鏉课旈崨顓狀唶闂佹儳娴氶崑鍛村矗韫囨稒鐓冪憸婊堝礈閻旂厧钃熺€广儱顦悡娑樏归敐鍛暈婵炲牊鐓″铏圭磼濡偐鐣烘繝鐢靛仜閿曘倝锝炶箛鏇犵＜婵☆垵顕ч鎾绘⒑閹呯缂佺姴绉归崺鈧い鎺嗗亾闁挎洦浜璇测槈閵忕姷顔掗柣搴ㄦ涧閹芥粓鎮块崟顖涒拺閻犲洠鈧櫕鐏撻梺绋跨箲閿曘垽濡存担绯曟婵☆垳鍋炵敮鐐测槈閸偒妲归幖杈剧級閹达附鐓熼幖瀛樼箘缁佺兘鏌涚€ｎ偄濮嶉柛鈹惧亾濡炪倖甯婇懗鍫曞煀閺囥垺鍤曢柕鍫濐槹閻撴瑥顪冪€ｎ亝鎹ｉ悽顖涚〒缁辨帞绱掑Ο灏栧濠电偟鍘х换妯虹暦濠婂棭妲诲銈嗘礋娴滃爼寮婚敐澶嬪亹妞ゆ劦婢€婢规洟姊绘担鐟邦嚋婵炲弶鐗犲畷鎰亹閹烘垹锛欓梺绉嗗嫷娈曢柣鎾跺枛閺岀喐瀵肩€涙ɑ閿梺鍛婏耿濞佳囨箒濠电姴锕ょ€氼噣鎯岄幒妤佺厸鐎光偓閳ь剟宕伴幘璇茬劦妞ゆ帊鑳堕埊鏇熴亜椤撶偞宸濈紒顔碱煼瀵粙顢橀悢鍝勫箞闂備線娼ч悧鍡涘箠韫囨搩鍟呮繝闈涱儐閻撳啰鎲稿鍫濈婵犻潧顑戠紞鏍ь熆鐠鸿　濮囬柛婵嗗濞笺劑鏌嶈閸撴瑩鎮惧畡鎵虫斀闁糕€崇箲閻庡妫呴銏″婵炲弶锚閳绘捇宕滆绾捐棄霉閿濆懎顥忛柛搴㈡尰閵囧嫰寮撮悢灏佹灆閻庢鍣崳锝呯暦閻撳簶鏀介柛顐ｇ箓琚濇繝纰夌磿閸嬫垿宕愰弽顐ｆ殰闁圭儤顨呯壕鍦磽娴ｈ鐒介柍缁樻⒒閳ь剙绠嶉崕閬嵥囨导瀛樺亗婵炴垶鍩冮崑鎾荤嵁閸喖濮庨梺鍝ュ櫏閸嬪懏绌辨繝鍥ㄦ優闁革富鍘鹃敍婊堟煟閻樺弶鎼愮€殿喖鐖艰棢闁靛繈鍊栭悡娑㈡倶閻愰潧浜剧紒鈧€ｎ兘鍋撶憴鍕闁告鍥х厴闁硅揪绠戦悙濠勬喐鎼搭煈鏁傞柨鐔哄У閳锋帒銆掑锝呬壕濠电偠澹堝畷闈涱嚗婵犲洤绠氱憸婊冦€掔拠瑁佸綊鎮╁顔煎壈闂佽棄鍟伴崰鏍蓟閵娾晜鍋勯柛婵嗗珔閵忊懇鍋撻悷鐗堝暈缂佽鍟存俊鐢稿礋椤栨氨鐫勯梺閫炲苯澧寸€规洘娲熷畷妯侯啅椤斿吋顓块梻渚€娼ч…鍫ュ磿濞嗘挸绫嶉柛顐ゅ枎娴滃綊姊婚崒姘卞缂佸鍔曢埢浠嬵敂閸啿鎷虹紓鍌欑劍閿曗晛鈻撻弴鐘电＜妞ゆ棁濮ゅ畷宀€鈧娲樺浠嬪春閳ь剚銇勯幒宥夋濞存粍绮撻弻鐔煎传閸曨厜銉╂煕韫囨挾鐒搁柡灞界Ч椤㈡稑鈽夊▎鎴О闂備線娼уú銈団偓姘嵆閵嗕礁顫滈埀顒勫箖濞嗘挸绾ч柟瀵稿Х瀹曡櫣绱撻崒姘偓椋庢閿熺姴绐楅柡宥庡幐閳ь剨绠戦悾锟犳焽閿曗偓濞堛劍绻涚€电孝妞ゆ垶鍔欏顐﹀炊椤掍胶鍘介梺鍝勫€圭€笛囧箚閸噥娈介柣鎰皺婢э附鎱ㄦ繝鍕笡闁瑰嘲鎳橀幖褰掓偡閹殿噮鍋ч梻鍌欑劍鐎笛冪暆閹间礁钃熸繛鎴欏灪閸嬪嫰姊洪崹顕呭剰濞寸姵鎸抽幃妤冩喆閸曨剙顦╅梺绋款儏閿曨亪鐛崘顭戠叆闁稿繐澧介崰鎾诲箯閻樿绠甸柟鍝勭Ф缁€瀣攽閻樺灚鏆╁┑顔惧厴瀵偊宕ㄦ繝鍐ㄥ伎闂佸湱铏庨崰鏍偪椤斿浜滈柡宥庡亜娴犳粌顩奸崨顓涙斀闁绘绮☉褔鏌ｅΔ鈧崯鏉戠暦閹达箑绠婚柤鎼佹涧閺嬪倿姊洪崨濠冨闁告挻鐟╄棟闁冲搫鎳忛埛鎴犵磼鐎ｎ偒鍎ラ柛搴＄箻閺屻劑寮村Ο鍝勫缂備礁鐭佹ご鍝ユ崲濠靛鐐婇柕濞垮劗閸嬫挻绻濆顓犲弮濠碘槅鍨崇亸銊ф濮樿埖鐓忓┑鐐靛亾濞呭棝鏌ｉ幘鍗炲姦闁哄矉绻濆畷姗€濡歌椤も偓闂備礁鎼Λ娆戝垝閹捐钃熸繛鎴炲焹閸嬫捇鏁愭惔鈥茬凹闁诲繐绻戞竟鍡欐閹烘梻纾兼俊顖濆亹閻ｉ潧顪冮妶搴′簼缂佽鐗撻妴浣肝熺悰鈩冾潔濠电偛妫楀ù姘閺嶎偆纾介柛灞捐壘閳ь剛鍏橀幊妤呭醇閺囩喐鍎柟鍏肩暘閸斿矂宕掗妸銉㈡斀闁稿本绮犻悞鍓х磼閻橀潧鈻堥柣鎿冨亰瀹曞爼濡歌婵洭姊虹粙娆惧剳闁哥姵鍔欐俊鐢稿礋椤斿墽鏉搁梺瑙勫礃濞夋盯路閳ь剟姊绘担铏瑰笡闁圭鐖煎畷鏇㈡偨缁嬭儻鎽曢梺璺ㄥ枔婵挳鎮欐繝鍐︿簻妞ゆ挾鍎愰崕娑樏瑰搴濋偗妤犵偛鍟～婊堝焵椤掑嫬鏄ラ柨鐔哄Т绾惧吋淇婇姘础闁烩晛閰ｅ缁樻媴閸涘﹥鍎撳┑鐐存綑閸婂湱绮嬪澶嬪€烽柣銏㈡暩閻撴捇姊洪悡搴綗闁稿﹥顨堟竟鏇㈡嚃閳哄啰锛濇繛杈剧秬椤曟牠鎮為悾宀€纾奸柣妯挎珪鐏忎即鏌曢崶褍顏い銏℃礋閺佹劙宕堕埡鍐╂緰濠碉紕鍋戦崐鎴﹀垂濞差亝鍋嬮柣妯款嚙閺勩儵鏌ｉ幇顔煎妺闁稿﹪鏀遍妵鍕箳瀹ュ牆鍘￠悷婊勬緲椤戝顫忕紒妯诲闁告稑锕ラ崕鎾绘⒑閸忓吋銇熼柛銊ョ－閸掓帡寮崼鐕佹濠电偞鍨兼禍顒勫礉瀹勯偊娓婚柕鍫濇噽缁犱即鏌ｅΔ鈧Λ娑氬垝婵犳凹鏁嶉柣鎰綑閳ь剙鐖奸弻锝夊箛椤栨氨鍘銈冨劚椤︾敻骞冩禒瀣垫晬闁挎繂鎳愭禒绋库攽椤旂》鍔熺紒顕呭灦楠炲繘宕ㄩ娑樻瀭闂佸憡娲嶉弲娆撳箣閻戣姤鈷掑ù锝勮閻掔偓銇勯幋婵囧櫧闁逞屽墯閸戝綊宕抽敐澶婃槬闁逞屽墯閵囧嫰骞掑鍫濆帯濡炪倧绲藉鍓佹崲濠靛顫呴柍钘夋嚀閳ь剙娼￠弻銊モ攽閸繀鍝楃紓浣哄У閻╊垶鐛Ο缁樺閻熸瑥瀚ㄦ禒銏狀渻閵堝啫鐏俊顐㈠暙閻ｇ兘濡搁埡濠冩櫖濠殿喗锕╅崕鐑藉Ψ閳哄倵鎷婚梺绋挎湰閻熴劑宕楀畝鈧槐鎺楊敋閸涱厾浠搁悗瑙勬礃缁诲倽鐏掗梻鍌氬€搁顓㈠礈閵娿儺娓婚柕鍫濇噽缁犵増淇婇銏㈢劯鐎规洘鍨块獮姗€骞囨担鐟板厞婵＄偑鍊栭幐楣冨窗閹捐绀勯柍銉﹀墯濞撳鏌曢崼婵嬵€楃€殿喓鍔戦弻娑欐償閳藉棛鍚嬮柦妯荤箞濮婃椽顢楅埀顒傜矓閻㈠憡鍋傞柡鍥╁枍缁诲棝鏌曢崼婵嗩伀妞わ讣绠撻弻宥囩磼濡崵顦梺閫炲苯澧い鏃€鐗犲畷鏉库槈閵忊晜鏅悷婊勬閵嗕礁螣閼姐倝妾紓浣割儏濞硷繝宕捄渚富闁靛牆妫楁慨褏绱撳鍛棦闁糕斁鍋撳銈嗗坊閸嬫挻绻涘顔煎箹妞ゎ偄绻掔槐鎺懳熺拠宸偓鎾绘⒑閸涘﹦鈽夐柨鏇樺€濆鎶藉醇閵夛腹鎷洪梺闈╁瘜閸欏酣鎮為悙顑句簻妞ゆ挾濮撮崢瀛橆殽閻愬弶顥㈢€规洜鍠栭、娑㈡晲閸℃ɑ鐝梻鍌欒兌缁垶宕濆Ο闂寸剨婵炲棙鎸婚崑鈺傜箾瀹割喕绨奸柍閿嬪灩缁辨挻鎷呮慨鎴邯閹ɑ娼忛妸銈囩畾濡炪倖鍔戦崹褰掝敂椤愩倗纾兼い鏃傗拡閻撳吋銇勯姀鈥冲摵闁糕斁鍋撳銈嗗笒鐎氼剟鎷戦悢鍏肩叆闁哄洦顨呮禍楣冩煣娴兼瑧鍒伴柕鍡樺笒椤繈鎮℃惔锝勭敾濠德板€栧瑙勭┍婵犲洦鍊锋い蹇撳閸嬫捁顦撮柟宄扮秺閹垽鎮℃惔锝庢Х闂備胶鎳撻悺銊ф崲瀹ュ拋鐒介柡宥冨妿缁犲墽鈧懓澹婇崰鏇犺姳閼姐倗纾奸柣妯哄船瀹撳棙顨ラ悙瀵稿婵炵厧绻樺畷婊嗩槼闁稿瑪鍥ㄢ拺濞村吋鐟х粔顔界箾娴ｅ啿娲ら悡姗€鏌熸潏鍓х暠闁绘搫绻濋弻娑㈠焺閸愶缚娌紓浣靛妼閵堢顫忓ú顏呭€婚柍鍝勫€归悵锕傛⒑閹肩偛濮€婵炲鐩幃鎯х暋閹冲﹥妞介、鏃堝礋椤撶偛袝濠碉紕鍋戦崐鏍暜婵犲洦鈷旂€广儱妫涢々鍙夌節婵犲倻澧涢柣鎾寸懇閺屾稑鈹戦崱妤婁紑闁煎弶鐗犲娲川婵犲啰鍙嗙紓浣割槸缂嶅﹤顕ｆ繝姘嵆闁靛繒濮烽崐鐐烘⒑闂堟丹娑㈠川椤栨稒鐦掗梻鍌氬€风欢姘跺焵椤掍胶銆掗柍瑙勫浮閺屾盯寮捄銊愩倝鏌熼獮鍨仼闁宠鍨归埀顒婄秵娴滄粎绮ｅ☉姗嗘富闁靛牆妫欑粈鈧梺鐟板暱缁夌懓鐣烽鈶芥棃宕橀鍡闯闂備胶顭堥張顒勬偡閿斿墽鐭堥柡澶嬵儥濞撳鏌℃径瀣仸闁瑰弶鎮傞弻鈩冪瑹閸パ勭彎濡ょ姷鍋炵敮鎺曠亙闁诲函缍嗛崜娑㈠煟閵堝棛绡€闁汇垽娼у瓭闂佹寧娲忛崐婵嬪箖瑜斿畷鍗炩槈濮橆剛銈﹂梻渚€娼ф蹇曟閺囩姷涓嶅Δ锝呭暞閻撴洟鏌嶉埡浣告灓婵炲牊顭囩槐鎺楁偐閾忣偆鍑￠柧缁樼墵閺岋繝宕橀妸銉㈠亾閼姐倕顥氬ù鐘差儐閻撴洟鎮橀悙鏉戠濠㈣锕㈤弻宥堫檨闁告挻宀搁獮鍐磼濮樿鲸娈鹃梺褰掑亰閸欏骸危瑜版帒绠规繛锝庡墮閻掓椽鏌涚€ｃ劌濮傛慨濠呮閹瑰嫰濡搁妷锔句簴濠电姵顔栭崰妤呭箰閸愬樊娼栧┑鐘冲嚬閺佸秵绻涢幋鐐靛ⅶ缂併劌顭峰娲传閸曨剙顦╁銈冨妼閹冲繒绮嬪鍡愬亝闁告劏鏅涢埀顒傛暬閹嘲鈻庤箛鎿冧痪缂備讲鍋撻柍褜鍓欓埞鎴︽偐椤愵澀澹曢梻鍌欑贰閸撴瑧绮旂€靛摜涓嶉柡灞诲劜閻撴洟鏌￠崶銉ュ闁诲骏绻濋弻鐔碱敍濠婂啩妲愰梺璇″枛閸㈡煡鍩㈡惔銈囩杸闁瑰灝鍟╅惀顏呬繆閻愵亜鈧牕顫忛悷鎳婃椽鎮㈡總澶嬬稁缂傚倷鐒﹁摫濠殿垰顕槐鎺戔槈濮楀棗鍓辩紓鍌氱Т閻楀﹦鎹㈠┑瀣潊闁靛繆鈧櫕鐣繝纰樻閸嬪懘鎮烽埡渚囧殨闁肩⒈鍓氬畷澶娒归敐鍡樼婵☆偄鍟悾鐑藉Ψ閳哄倸鐧勬繝銏ｅ煐钃遍柍璇茬墦閹鎲撮崟顒傤槬闂侀潧鐗婇幃鍌炵嵁閸愵喖顫呴柕鍫濇閸庮亪鏌ｉ悩鍙夌闁逞屽墲濞呮洖鈻嶅Δ浣虹瘈闁汇垽娼у暩闂佽桨鐒﹂幃鍌氱暦閺囥垹绠ｉ柣妯兼暩椤︻垶姊虹化鏇炲⒉缂佸鍨圭划鍫ュ醇閻旇櫣顔曢梺绯曞墲钃遍悘蹇庡嵆閺屾稒绻濋崒婊冪厽闂佸搫鑻粔鐟扮暦椤愶箑绀嬫い鎰剁稻椤斿秶绱撴担鐟板姢濠⒀傜矙瀵煡顢曢敃鈧悞鍨亜閹哄棗浜剧紓浣哄Т缁夌懓鐣烽弴銏＄劶鐎广儱鎳愰鍡涙⒑绾懏褰у┑鈥虫喘瀹曪綁寮撮悢缈犵盎闂佸湱鍎ら崹鐢稿焵椤掑倹鏆€规洘鍨块獮姗€寮妷锔句簴闂備礁澹婇悡鍫ュ窗濡ゅ懏鍋熸い鏇楀亾婵﹨娅ｇ划娆忊枎閹冨闂備焦瀵уú锔界椤忓牆绠栧ù鍏兼儗閺佸鏌嶈閸撴瑩鎮鹃悜钘夐唶闁哄洢鍔嶉弲銏ゆ⒑闁偛鑻晶浼存煟閵夘喕娴锋い锕€缍婇弻锛勪沪閸撗勫垱闂佺偨鍎荤粻鎾荤嵁鐎ｎ亖鏀介柛銉㈡櫃婢规洟姊婚崒娆掑厡缂侇噮鍨崇划娆撳醇閵夈儳鏌у┑鐘诧工鐎氼噣鍩炲鍛斀闁绘ê寮舵径鍕煕婵犲洦鏁遍柕鍥у缁犳盯骞橀幇浣锋闂備胶顭堥鍡涘箲閸パ屽殨濞寸姴顑愰弫鍥煟閹邦収鍟忛柛鐐舵硾閳规垶骞婇柛濞у懎绶ゅù鐘差儏閻ゎ喗銇勯幇鈺佲偓妤呮偝缂佹ü绻嗛柕鍫濇噺閸ｆ椽鏌ｉ幘瀵告噧闂囧鏌涜箛鎾虫倯缂傚秵鍨甸湁婵犲ň鍋撻柛妤佸▕瀵鍩勯崘鈺侇€撻梻鍌氱墐閺呯偤宕ラ锔解拺闁告繂瀚﹢浼存煟閳哄﹤鐏犳い鏇秮楠炴﹢顢欓崲澶嗘櫊閺屾洘寰勯崼婵嗗缂備胶濮垫竟鍡欐閹捐纾兼繛鍡樺姉閵堟澘顪冮妶鍡樿偁闁稿繒鍋撶粙鎴﹀煘閹寸姭鍋撻敐搴濇捣闁硅姤娲熷娲箰鎼达絿鐣靛銈忓瘜閸ㄥ磭鍒掔拠娴嬫闁靛骏绱曢崢閬嶆椤愩垺澶勯柟绋款煼楠炲骞栨担鍦幗闂佸疇妗ㄧ欢姘跺矗閸曨剚鍙忓┑鐘插暞閵囨繈鏌＄仦鑺ュ殗闁诡喗鐟╅幊鐘垫崉娓氼垯绱旀繝鐢靛Л閹峰啰浠﹂悾灞兼闂備礁鎼張顒勬儎椤栨稐绻嗛柟闂寸鍞悷婊冪焸閹艰鎯旈妸锔规嫼婵炴潙鍚嬮悷褔骞冩總鍛婄厱闊洦鏋傞鍫晪闁挎繂顦粻缁樸亜閺冨洦顥夊ù婊勭矒濮婃椽宕ㄦ繝鍕窗闂佺楠搁悿鍥磹閹绢喗鈷掗柛灞捐壘閳ь剟顥撶划鍫熺瑹閳ь剙鐣烽鐐查敜婵°倐鍋撶紒鐘侯潐閵囧嫰骞囬崜浣烘殸闂佹眹鍊ら崰鏍箒闂佺粯鎸稿ù鐑藉箺閻樼粯鐓曢悗锝庝簻閳ь剙娼￠獮鍐ㄎ旈崨顔芥珳闁硅偐琛ラ崜婵嬫倶瀹ュ鈷戠紒瀣儥閸庡矂鏌涢幘瀵哥畼闁瑰箍鍨归埞鎴﹀炊閳哄啰妲囬梻浣侯焾閺堫剛绮欓幋婵冩瀺闁挎繂鎷嬪〒濠氭煏閸繄绠抽柛鎺嶅嵆閺屾洟宕奸悢绋库偓鎰殽閻愭彃鏆炵紒鍌涘笧閳ь剨绲介悘姘跺疾椤掆偓閳规垿鎮欓弶鎴犱桓闁藉啴浜堕幃褰掑炊閳轰椒妲愬┑顔硷躬缂傛岸濡甸幇鏉跨闁规儳鐡ㄥ▓鎼佹⒒娴ｈ鍋犻柛鏂胯嫰椤洭鏁撻悩闈涚ウ闂佸憡鍔﹂崰鏍綖閸涘瓨鐓忛柛顐ｇ箖閸ｅ摜绱掗崡鐐靛煟婵﹥妞藉Λ鍐ㄢ槈瀹曞洨顢呴梺璇茬箳閸嬬姵鎱ㄩ妶鍛瀺婵°倕鎳忛埛鎺楁煕鐏炴崘澹橀柍褜鍓涢崗姗€骞婂Δ鍛唶闁哄洨鍋熼悿鍥⒑閻熸澘鈷旂紒顕呭灦瀹曟垿濡舵径瀣帾婵犵數鍋熼崑鎾斥枍閸℃稒鐓曢悗锝呭缁♀偓闂佸搫鏈ú妯侯嚗閸曨垰骞㈡俊顖濆吹瑜板棝姊绘担渚劸闁挎洏鍊濋幃銉︾附缁嬭儻鎽曢悗骞垮劚椤︻垱瀵奸悩缁樼厱闁哄洢鍔屾晶顔界箾閸涱偄鈧繂顫忛搹鍦＜婵☆垵顕ч弳妤呮⒑閸濄儱校闁绘濮撮锝嗙節濮橆厼浜滈梺缁樻尭濞寸兘鎮炬ィ鍐╁仭婵犲﹤瀚惌鎺斺偓瑙勬礈閺佸骞冮姀銈呯闁兼祴鏅涚敮妤呮⒒娴ｈ棄袚闁挎碍銇勯敃浣诡棄閾伙綁鏌嶈閸撴瑩鍩為幋锕€鐓￠柛鈩冦仦缁ㄧ敻姊虹紒妯洪嚋缂佺姵鍨块、姘跺Ψ閳轰胶顦板銈嗙墬濮樸劑鎮块埀顒佷繆閻愵亜鈧牠骞愰悙顒佸弿闁哄鍩堥崵鏇㈡煣韫囷絽浜炵紒鈾€鍋撻梻浣圭湽閸ㄨ棄顭囪閸┿垽宕奸悢铏诡啎婵炶揪绲介崯鍧楀触濡　妲堟俊顖炴敱閻庡姊鸿ぐ鎺戜喊闁告挻绋撶划锝夋倷閻戞ǚ鎷洪梺鍛婄☉閿曘儲寰勯崟顖涚厱闁靛ň鏅欓幉楣冩煙椤曞棛绡€鐎殿喗鎸虫慨鈧柨娑樺鐢箖姊绘担绋款棌闁稿鎳愰幑銏ゅ磼閻愯尙鍔﹀銈嗗坊閸嬫捇鏌熺拠褏纾跨紒顔碱儏椤撳吋寰勬繝鍕毎闁荤喐绮岄ˇ闈涱嚕閵婏妇顩烽悗锝庡亞閸樿棄鈹戦埥鍡楃仴婵炲拑绲剧粋鎺戔槈閵忥紕鍘搁梺绯曗偓宕囩婵炲懎锕弻锛勪沪閸撗佲偓鎺楁煃瑜滈崜銊х礊閸℃稑纾婚柛鈩冾樅濞差亜绠绘い鏃傛櫕閸橀潧顪冮妶鍡樼厽闁告柨鐬奸埀顒佸嚬閸犳艾顕ｈ閸┾偓妞ゆ帒瀚埛鎴︽煙閼测晛浠滈柛鏃€锕㈤弻娑欐償椤斿吋鐝濋悗瑙勬礃閸ㄥ潡鐛Ο鍏煎珰闁肩⒈鍓﹀Σ浼存⒒娴ｇ鏆遍柟纰卞亰瀹曨垱瀵肩€涙ê鍓ㄩ梺鍓插亖閸庢煡鍩涢幋锔界厵闁兼祴鏅涙禒婊堟煕閺傚搫浜鹃梻鍌欑閹测剝绗熷Δ鍛瀭闁告鍊?*/}
      <Sidebar />

      {/* 闂傚倸鍊搁崐鎼佸磹閹间礁纾归柟闂寸绾惧綊鏌熼梻瀵割槮缁炬儳缍婇弻鐔兼⒒鐎靛壊妲紒鐐劤缂嶅﹪寮婚悢鍏尖拻閻庨潧澹婂Σ顔剧磼閻愵剙鍔ょ紓宥咃躬瀵鎮㈤崗灏栨嫽闁诲酣娼ф竟濠偽ｉ鍓х＜闁绘劦鍓欓崝銈囩磽瀹ュ拑韬€殿喖顭烽幃銏ゅ礂鐏忔牗瀚介梺璇查叄濞佳勭珶婵犲伣锝夘敊閸撗咃紲闂佺粯鍔﹂崜娆撳礉閵堝洨纾界€广儱鎷戦煬顒傗偓娈垮枛椤兘骞冮姀銈呯閻忓繑鐗楃€氫粙姊虹拠鏌ュ弰婵炰匠鍕彾濠电姴浼ｉ敐澶樻晩闁告挆鍜冪床闂備浇顕栭崹搴ㄥ礃閿濆棗鐦遍梻鍌欒兌椤㈠﹤鈻嶉弴銏犵闁搞儺鍓欓悘鎶芥煛閸愩劎澧曠紒鈧崘鈹夸簻闊洤娴烽ˇ锕€霉濠婂牏鐣洪柡灞诲妼閳规垿宕卞▎蹇撴瘓缂傚倷闄嶉崝宀勫Χ閹间礁钃熼柣鏂垮悑閸庡矂鏌涘┑鍕姢鐞氾箓姊绘担鍛婃儓闁活厼顦辩槐鐐寸瑹閳ь剟濡存担鍓叉建闁逞屽墴楠炲啫鈻庨幘宕囶啇濡炪倖鎸鹃崳銉ノ涜濮婂宕掑▎鎴犵崲濠电偘鍖犻崗鐐☉閳诲酣骞嬮悙瀛橆唶闂備礁婀遍崕銈夈€冮幇顔剧闁哄秲鍔庣弧鈧梻鍌氱墛娓氭宕曢幇鐗堢厸闁告侗鍠氶崣鈧梺鍝勬湰缁嬫垿鍩ユ径鎰闁绘劕妯婂缁樹繆閻愵亜鈧垿宕曢弻銉﹀殞濡わ絽鍟悡姗€鏌熺€电浠滅紒鐘靛█濮婅櫣绮欓崠鈩冩暰濡炪們鍔屽Λ婵嬬嵁閸儱惟闁冲搫鍊搁埀顒€顭烽弻锕€螣娓氼垱楔闂佹寧绋掔粙鎴﹀煘閹达附鍊烽柡澶嬪灩娴滃爼姊洪悷鎵紞闁稿鍊曢悾鐑藉醇閺囥劍鏅㈡繛杈剧秮閺呰尙绱撻幘鍓佺＝闁稿本鐟чˇ锔姐亜閹存繃顥犻柍褜鍓涢悷鎶藉炊閵娿儮鍋撻崹顐犱簻闁圭儤鍨甸顏堟煃闁垮鐏撮柡宀嬬秮閹垽宕ㄦ繝鍕殥闂備焦濞婇弨鍗烆潖閼姐倖顫曢柟鐑橆殢閺佸鏌涘☉鍗炲箻濞寸姵鎮傞幃妤冩喆閸曨剛顦ㄩ梺鎼炲妼濞硷繝鎮伴鈧畷鍫曨敆婢跺娅嶆繝鐢靛Т鑹岄柛瀣尵缁辨帡濡搁妷顔惧悑濠殿喖锕紓姘跺Φ閹版澘绠抽柟瀛樼矊閺嬪牓姊绘担鍛婃喐濠殿喚鏁婚幃褔鎮╁顔兼闂佸憡绋戦敃銉╁磿閻斿吋鐓冩い鎾跺仜椤ｆ娊鏌熼搹顐ｅ磳闁炽儻绠撴俊鎼佸煛娓氣偓閸炲爼姊洪棃娑氱疄闁搞劌鎼闁搞儺鍓氶埛鎺懨归敐鍛暈闁诡垰鐗撻幃璺侯潩閻撳簼鍠婇悗瑙勬礃缁诲牓鐛€ｎ亖鏀介柟閭﹀墯椤撳潡姊绘担鍛婅础闁惧繐閰ｅ畷鏉课旈崨顓狅紮闂備礁鐏濋鍥╃不妤ｅ啯鐓涘璺侯儏閻掗箖鏌涙惔锛勭闂囧绻濇繝鍌滃ⅱ闁伙絾妞介弻鈥崇暆閳ь剟宕伴弽褜娼栭柤濮愬€愰崑鎾绘偨濞堣法鍔告繝纰樷偓鑼煓婵﹨娅ｇ划娆撳礌閳ュ厖绱ｉ梻浣规偠閸ㄦ椽鎮￠敓鐘叉槬闁绘劕鎼粻锝夋煥閺冨洦顥夊ù婊冪秺濮婃椽宕烽鐘茬闁汇埄鍨遍〃鍛村煝閹捐妲肩紓浣虹帛缁嬫捇鍩€椤掍胶鈯曟い顓炴喘閹瞼鈧綆鍓涚壕鍏笺亜閺冨洤袚鐎规洖鐬奸埀顒侇問閸犳牠鈥﹂悜钘夌畺闁靛繈鍊栭崑鍌炲箹鐎涙绠橀柣鎰躬濮婄粯鎷呴崨濠傛殘濠电偠顕滅粻鎾崇暦濠婂牊鏅濋柍褜鍓濋悘瀣⒑缂佹ê濮囨い鏇ㄥ幘缁粯銈ｉ崘鈺佲偓鍨箾閹寸偟鎳愰柣鎺嶇矙閺岋綁顢橀悜鍥т紣濡炪値鍙€閸庡藝閹绢喗鐓涢柛婊€绀佹禍婊堝础闁秵鐓欓柣妤€鐗婄欢鑼磼閻樺樊鐓奸柟顔筋殔閳藉鈻嶉褌閭い銏℃崌楠炴绱掑Ο閿嬪闂備胶鍘ч～鏇㈠磹閺囥垹鍑犻柟瀵稿仧缁♀偓闂侀潧绻嗗Σ鍕嚀閸ф鐓ユ繝闈涚墕娴犳粍銇勯幘鐐藉仮鐎规洦浜濋幏鍛存偡閹殿喗袙闂傚倸鍊风欢姘焽瑜旈幃褔宕卞☉妯兼焾濡炪倖鍔х徊鑲╂崲閸℃せ鏀介柛灞剧閸熺偤鏌ｉ幘鍗炲姦闁哄矉绻濆畷鍫曞Ψ閵夈儺鐎遍梻鍌欑贰閸欏酣宕归崼鏇炶摕闁绘梻鈷堥弫濠囨偣閸ャ劌绲荤紒渚囧枛椤啴濡堕崘銊т痪閻庡厜鍋撻柟闂寸閺勩儵鏌嶈閸撴岸濡甸崟顖氱闁糕剝銇炴竟鏇熶繆閻愵亜鈧牕煤閳哄啫绶ら柛鎾楀懐鐒块梺鍦劋閺岋繝宕戦幘缁樻櫖闁瑰吀绀佹禍楣冩⒑缁嬫鍎愰柟鐟版搐椤曪絾绂掔€ｅ灚鏅ｉ梺缁樺姇缁夋煡宕濋幋锕€钃熼柡鍥╁枎缁剁偤鏌涢埄鍏╂垿鎮甸弮鍫熷€垫繛鍫濈仢閺嬬喐绻濋姀鈽呰€块柍銉︽瀹曟﹢顢欓崲澹洦鐓曢柟鎵虫櫅婵″灝霉閻樺啿鍔ゆい顏勫暣婵″爼宕橀妸銉€抽梻浣瑰濞诧附绂嶅鍫熷仼鐎瑰嫭鍣村ú顏嶆晜闁告洦鍘兼慨锔戒繆閻愵亜鈧牜鏁繝鍥ㄢ挃鐎广儱妫涢々鍙夌節婵犲倻澧涢柣鎾寸懇閺屾稑鈹戦崱妤婁紑闁哄秮鈧剚娓婚柕鍫濈箳閻ｅ灚銇勯妷锔藉暗婵″弶鍔欓獮鎺楀籍閳ь剛鈧碍宀搁弻娑樷枎韫囷絾鈻撳┑鈽嗗亞閸嬨倕顫忛搹鍏夊亾閸︻厼顎屾繛鍏煎姍閺屾盯濡搁妷褌铏庨梺浼欑悼閸忔﹢鐛幒妤€绠ｆい鎾跺枎閸忓﹥淇婇悙顏勨偓鏍箰妤ｅ啫纾婚柣鎰ゴ閺嬫梹鎱ㄥ璇蹭壕濠殿喖锕︾划顖炲箯閸涘瓨鎯為柣鐔稿椤愬ジ姊绘担绛嬫綈闁烩剝娲熼、姘愁槾闁告瑥鎳樺铏圭磼濡儵鎷婚梺鍛婎焼閸涱垯绗夐梺鍝勭Р閸斿秹宕ｈ箛鏂剧箚闁绘劙顤傞崵娆徝瑰鍫㈢暫婵﹨娅ｉ幏鐘诲灳閾忣偆浜堕梻浣藉吹閸ｏ妇绮婚幘璇叉瀬鐎广儱顦粻娑欍亜閹达絽袚闁哄倵鍋撻梻鍌欒兌绾爼宕滃┑瀣櫇闁冲搫鎳庨懜褰掓煕濞嗗浚妲虹紒鈾€鍋撻梻浣圭湽閸ㄨ棄顭囪閺嗏晜淇婇悙顏勨偓褏绱為崱娑樼獥婵﹩鍎甸敐澶婄疀闁哄鐏濆畵鍡涙⒑闂堟稓绠冲┑顔惧厴瀵槒顦叉い顏勫暣婵″爼宕卞Δ鈧～鍥⒑缁嬪尅鏀婚柣妤冨█閺佹劙鎮欓崫鍕祮闂侀潧楠忕槐鏇㈠储閻㈠憡鈷戠紓浣姑悘锕傛嫅闁秵鐓冮梺鍨儏缁椦囨煟閵夘喕閭鐐叉椤︽煡鏌熼钘夌仴閼挎劙鏌涢妷鎴濈Х閸氼偄顪冮妶鍐ㄧ仾缂佸鍨块敐鐐测攽鐎ｅ灚鏅㈡繛杈剧悼绾爼宕戦幘娲绘晬闁绘劗琛ラ幏娲⒑閸涘﹦鈽夐柨鏇樺€楃划顓烆潩鏉堚晝锛滈柣搴秵閸嬪嫰鎮橀柆宥嗙厽闊洦鎸搁弳锝嗘叏婵犲懏顏犵紒杈ㄥ笒椤粓宕奸敐鍌氫壕闁圭娴风粻鎯归敐鍛毐閻庢凹鍣ｉ妴鍛存煥鐎ｎ剛鐦堟繝鐢靛Т閸婃悂顢旈妷銉冪懓顭ㄩ崟顓犵厜闂佸搫鐬奸崰鎾诲焵椤掍胶鈯曟い顓炴川缁寮介鐔哄幈闂侀潧鐗嗛幊蹇涘窗濮椻偓閺岋紕浠﹂崜褎鍒涢梺绯曟櫇閸嬨倕鐣疯ぐ鎺濇晩闁告瑣鍎冲Λ顖炴⒒閸屾瑦绁版い鏇熺墵瀹曞綊宕￠悙宥嗙洴瀹曟﹢鍩￠埀顒傛崲閸℃稒鐓曟い鎰剁稻缁€鈧梺缁樺姇閿曨亪寮诲澶婁紶闁告洦鍋€閸嬫捇宕烽鐕佸仺濡炪倖鍔ч梽鍕煕閹烘鐓曢悘鐐插⒔閹冲懏銇勯敂鑲╃暤闁哄瞼鍠撻崰濠囧础閻愭壆鐩庨梺缁樻尪閸婃繈寮婚妸鈺佸嵆婵°倐鍋撳ù婊勫劤椤啴濡舵惔鈥茬凹缂備浇顕ч悧濠冪┍婵犲洤绠瑰ù锝堝€介妸鈺佺婵烇綆鍓欓悘顔界箾閹绘帞鎽犻柕鍥у婵偓闁挎稑瀚崚娑㈡⒑鐠団€虫灍闁荤啙鍥х闁圭儤姊归崰鍡涙煕閺囥劌浜藉ù?main 闂傚倸鍊搁崐鎼佸磹閹间礁纾归柟闂寸绾惧綊鏌熼梻瀵割槮缁炬儳缍婇弻鐔兼⒒鐎靛壊妲紒鐐劤缂嶅﹪寮婚悢鍏尖拻閻庨潧澹婂Σ顔剧磼閻愵剙鍔ょ紓宥咃躬瀵鎮㈤崗灏栨嫽闁诲酣娼ф竟濠偽ｉ鍓х＜闁绘劦鍓欓崝銈囩磽瀹ュ拑韬€殿喖顭烽幃銏ゅ礂鐏忔牗瀚介梺璇查叄濞佳勭珶婵犲伣锝夘敊閸撗咃紲闂佺粯鍔﹂崜娆撳礉閵堝洨纾界€广儱鎷戦煬顒傗偓娈垮枛椤兘骞冮姀銈呯閻忓繑鐗楃€氫粙姊虹拠鏌ュ弰婵炰匠鍕彾濠电姴浼ｉ敐澶樻晩闁告挆鍜冪床闂備浇顕栭崹搴ㄥ礃閿濆棗鐦遍梻鍌欒兌椤㈠﹤鈻嶉弴銏犵闁搞儺鍓欓悘鎶芥煛閸愩劎澧曠紒鈧崘鈹夸簻闊洤娴烽ˇ锕€霉濠婂牏鐣洪柡灞诲妼閳规垿宕卞▎蹇撴瘓缂傚倷闄嶉崝宀勫Χ閹间礁钃熼柣鏂垮悑閸庡矂鏌涘┑鍕姢鐞氾箓姊绘担鍛婃儓闁活厼顦辩槐鐐寸瑹閳ь剟濡存担鍓叉建闁逞屽墴楠炲啫鈻庨幘宕囶啇濡炪倖鎸鹃崳銉ノ涜濮婂宕掑▎鎴犵崲濠电偘鍖犻崗鐐☉閳诲酣骞嬮悙瀛橆唶闂備礁婀遍崕銈夈€冮幇顔剧闁哄秲鍔庣弧鈧梻鍌氱墛娓氭宕曢幇鐗堢厸闁告侗鍠氶崣鈧梺鍝勬湰缁嬫垿鍩ユ径鎰闁绘劕妯婂缁樹繆閻愵亜鈧垿宕曢弻銉﹀殞濡わ絽鍟悡姗€鏌熺€电浠滅紒鐘靛█濮婅櫣绮欓崠鈩冩暰濡炪們鍔屽Λ婵嬬嵁閸儱惟闁冲搫鍊搁埀顒€顭烽弻锕€螣娓氼垱楔闂佹寧绋掔粙鎴﹀煘閹达附鍊烽柡澶嬪灩娴滃爼姊洪悷鎵紞闁稿鍊曢悾鐑藉醇閺囥劍鏅㈡繛杈剧秮閺呰尙绱撻幘鍓佺＝闁稿本鐟чˇ锔姐亜閹存繃顥犻柍褜鍓涢悷鎶藉炊閵娿儮鍋撻崹顐犱簻闁圭儤鍨甸顏堟煃闁垮鐏撮柡宀嬬秮閹垽宕ㄦ繝鍕殥闂備焦濞婇弨鍗烆潖閼姐倖顫曢柟鐑橆殢閺佸鏌涘☉鍗炲箻濞寸姵鎮傞幃妤冩喆閸曨剛顦ㄩ梺鎼炲妼濞硷繝鎮伴鈧畷鍫曨敆娴ｉ晲缃曢梻浣稿閸嬩線宕硅ぐ鎺斿祦闁割偁鍎查埛鎺懨归敐鍛喐缂佸妞介弻娑氣偓锝庝悍闊剛鈧娲栫紞濠囩嵁瀹ュ鏁婄紒娑橆儐缂嶆姊绘担鐟邦嚋婵炲弶鐗犲畷鎰亹閹烘挸浜楅梺缁樻煥閸氬鎮¤箛娑氬彄闁搞儯鍔嶇粈鈧銈呴閻倿寮婚敐澶婄闁告劕寮堕崐顖炴⒑闁稓鈹掗柛鏂跨Ф閹广垹鈹戠€ｎ亞顦板銈嗘尵閸嬬喖顢曟總鍛娾拻濞达絿鍎ら崵鈧梺鎼炲灪閻擄繝鐛繝鍌ゆ建闁逞屽墴閻涱噣宕橀钘夆偓濠氭煠閹帒鍔ら柛鏃傚厴濮婃椽骞愭惔銏紩闂佺顑嗛幐鑽ゆ崲濞戙垹閱囬柣鏃囨閻ｈ櫣绱撴担铏瑰笡缂佽鐗撻獮鍐╃鐎ｎ偒妫冨┑鐐村灦椤ㄥ牓骞戦弴銏＄厽閹兼番鍩勯崯蹇涙煕閻樺磭澧甸柟顔哄劦閹剝鎯旈敐鍡橆啎闁荤喐绮庢晶妤冩暜閹烘鐓ラ柕鍫濇缁诲棝鏌曢崼婵嗏偓鍛婄閸撗呯＝濞达絽鎼牎闂佺粯顨堟繛鈧€殿喖顭烽弫鎰緞婵犲嫮鏉告俊鐐€栧濠氬储瑜庢穱濠偯洪鍛嫼闂佸憡绻傜€氼參宕抽搹鍦＜閻犲洩灏欐晶锔锯偓娈垮枦椤曆囧煡婢跺娼╂い鎰剁到婵即姊绘担铏瑰笡闁告棑绠撳畷婊冣槈濡攱鐏侀梺闈涚墕椤︿即鍩涢幋鐐村弿闁荤喓澧楅幖鎰版煃瑜滈崜姘洪弽顐㈠疾婵＄偑鍊栭幐鍫曞垂閸︻厾涓嶉柡宥冨妺缁诲棝鏌曢崼婵囧櫤闁革絽婀辩槐鎺楀焵椤掑嫬纾兼慨妯垮亹閸炵敻鏌ｉ悩鐑橆仩閻忓繈鍔岄～蹇撐旈埀顒勨€︾捄銊﹀枂闁告洦鍓涢ˇ鏉库攽椤旂》鍔熺紒顕呭灦楠炲繘宕ㄩ弶鎴濈獩婵犵數濮撮崐鐟扳枔濡崵绡€闁汇垽娼ф禒鈺傘亜閺囩喓鐭岀紒顔碱煼楠炴ê鐣烽崶銊︻啎婵犲痉鏉库偓鎰板磻閹炬番浜滄い鎰剁悼閻帡鏌涢埞鎯т壕婵＄偑鍊栫敮鎺斺偓姘煎枛閻ｅ灚绗熼埀顒勬偂椤愶箑鐐婇柕濠忓椤︻厾绱掗悙顒€鍔ら柛姘儐缁岃鲸绻濋崶鑸垫櫖濠电娀娼уΛ鏂啃уΔ鈧—鍐Χ閸℃ǚ鎷瑰┑鐐跺皺閸犳牕顕ｆ繝姘労闁告劑鍔庣粣鐐寸節閻㈤潧孝閻庢凹鍓熼妴鍌炴倻濡偐鐦堥梺鍐茬殱閸嬫捇鏌涘☉鍗炴灍闁绘繍浜炵槐鎾寸瑹閸パ勭亶濠碘槅鍋勯崯鎾Υ娴ｈ倽鏃€鎷呴悷閭︹偓鎾绘⒑缁嬭法绠伴柟鑺ョ矒閹嫭鎯旈～顓犵畾闂佺粯鍔︽禍婊堝焵椤掍胶澧电€规洘绻堥獮瀣晝閳ь剟寮伴妷鈺傜厱闁哄洢鍔岄埀顒傚█閹垽鎮℃惔锝呭Е婵＄偑鍊栫敮鎺斺偓姘煎弮瀹曟劙鎮介崨濠備画濠电偛妫楃换鎰邦敂椤忓棛纾奸柍褜鍓熷畷姗€顢欓悾灞藉箞闂備線娼ч…鍫ュ磿閺屻儱纾婚柕澶涘瘜濞堜粙鏌ｉ幇顓炵祷闁哄棴缍侀弻娑㈠煛鐎ｎ剛鐦堥悗瑙勬礃閿曘垽銆侀弮鍫濆耿妞ゆ挾濮寸花銉︾節閻㈤潧啸妞わ綀妫勫嵄闁告稒娼欓崹鍌炴煙閹増顥夐柛灞诲妿閹叉悂寮崼鐔蜂粧濡炪倖娲嶉崑鎾垛偓瑙勬礀閵堝憡淇婇悜鑺ユ櫆閻熸瑥瀚鐑樼節閻㈤潧浠╅柟娲讳簽瀵板﹥绂掔€ｎ亞鐤呴梺璺ㄥ枔婵绮诲鑸电厱妞ゆ劗濮撮崝婊堟煟閹惧瓨绀€闁宠鍨块幃鈺呭矗婢跺﹥顏℃俊鐐€戦崕閬嵥囬悽绋胯摕鐎广儱娲ㄧ壕鍏间繆椤栨稒銇熸俊顐㈠暣閹鈻撻崹顔界亶闂佺懓鎲℃繛濠傜暦鐟欏嫨鍋呴柛鎰╁妽椤ユ繈姊洪棃娑辨Ф闁稿海澧楃粩鐔煎即閵忊檧鎷洪梺闈╁瘜閸欌偓婵＄偓鎮傞弻娑㈡偐閹颁焦鐤侀梺绯曟櫆閻╊垶鐛幒妤€绠犻柕濞垮劤缁夋椽鏌℃担鐟板鐎规洏鍔戦、娆撳礂閸忚偐鏆梻鍌氬€烽懗鍫曘€佹繝鍕剨婵炲棙鎸撮埀顒婄畵瀹曞ジ濡烽妷褍骞嬮梻浣侯攰閹活亞鈧潧鐭傚顐ｇ節閸ャ劎鍘鹃梺璇″幗鐢帡宕濆鑸电厱闁绘劕妯婂Ο鈧┑顔硷功閸庛倕顭囬鍫濈妞ゆ洖鎳忚ⅵ闂傚倷绀侀幗婊堝窗鎼淬劍鍋ら柕濠忓閳瑰秴鈹戦悩鍙夊闁搞倕顑夊濠氬醇閻旀亽鈧帞绱掗幇顔间粶闁宠鍨块崺銉╁幢濡ゅ啩鍖栫紓鍌欑贰閸ｎ噣宕规导鏉戠厺鐎广儱鎷嬮崥瀣煕濞戝彉绨奸柡鍌楀亾闂傚倷鑳剁划顖炩€﹂崶鈺佸灊妞ゆ牗鍩冨Σ鍫㈡喐閺冨牆钃熸繛鎴炵懅缁♀偓闂佺琚崐妤呭触鐎ｎ喗鈷戦柣鎰閸旂數绱掗悩铏碍闁伙綁鏀辩缓鐣岀矙鐠囦勘鍔戦弻銊╁即濡も偓娴滈箖姊洪柅鐐茶嫰婢ь噣鏌涢姀锛勫弨闁糕晝鍋ら獮瀣晜閽樺姹楅梻浣告啞閻熴儵藝椤栫倛鍥煛閸涱喒鎷虹紓鍌欑劍钃遍悘蹇ｅ弮閺屾盯鎮㈤崨濠傚攭閻庢鍠涢褔鍩ユ径濞㈢喖鏌ㄧ€ｎ偅婢戦梻鍌欒兌绾爼宕滃┑瀣ㄢ偓鍐疀閺冨偆娴勬繝闈涘€搁幉锟犲煕閹达附鐓曟繝闈涙椤忣亝銇勯妷褍鈻堥柡灞剧洴閹晛鐣烽崶褉鎷伴柣搴㈩問閸犳盯顢氳閸┿儲寰勯幇顒夋綂闂佺粯蓱閸撴艾螞閻斿吋鈷戦柤濮愬€曟牎婵炲瓨绮堢划娆忕暦濠靛洦鍎熼柕蹇婃櫆椤斿嫰姊婚崒姘偓鎼佸磹妞嬪海鐭嗗〒姘ｅ亾妤犵偞鐗犻、鏇㈡晜閽樺澹掑┑鐘灱濞夋盯鎳熼婊勵偨闁靛牆鎲橀弮鍫熸櫜闁告侗鍘藉▓顓犵磽娴ｅ搫校鐎光偓閹间礁钃熼柨鐔哄Т缁€鍐煏婵炑冨枤閺夋悂姊绘担鍛婃儓闁瑰嘲顑夊畷婊堟偄閻撳氦鎽曞┑鐐村灟閸ㄥ綊宕￠幎鑺ョ厪濠电偛鐏濋崝姘辩磼閻樺弶鎯堥柍瑙勫灴閹瑩鎳犻鈧埛鍫ユ⒑閹肩偛濮€婵炲鐩敐鐐剁疀閺囩姷锛滃┑鈽嗗灥椤曆囶敁閹惧绠鹃柟鐐綑閸ゎ剟鏌涢妸锕€鈻曠€规洘绻堥獮鏍ㄦ媴閸忓瀚藉┑鐐舵彧缁插潡鈥﹂崼銏ｅС闁煎鍊楃壕濂告煙缂佹ê绗掗柍閿嬫⒒缁辨帡顢欑喊鍗炲壈濡炪倖鎸搁崥瀣嚗閸曨剛绡€闁告洦鍘藉В搴ㄦ⒒閸屾瑨鍏岀紒顕呭灦閵嗗啴宕ㄧ€涙ê浜卞┑鐘诧工閸氭ê鈽夐姀鐘栤晠鏌曟径鍫濈仾闁哄倵鍋撻梻鍌欑劍鐎笛呯矙閹寸姭鍋撳鐓庡缂佸倸绉电缓浠嬪川婵犲嫬骞堝┑鐘垫暩婵挳宕悧鍫熸珷闁汇垹鎲￠悡娆愩亜閺傝濡奸柛鐘冲哺閹繝濡烽埡鍌滃幈濡炪倖鍔х徊璺ㄧ不濮椻偓閺屻劌鈽夊▎鎴炲垱濠殿喖锕ㄥ▍锝囨閹烘嚦鐔访虹紒姗嗘濠碉紕鍋戦崐鎴﹀磿閺屻儱绠查柛銉戝苯娈ㄩ梺瑙勫劶濡嫬娲块梻浣告啞娓氭宕戦埀顒勬煕鐎ｎ偅宕屾鐐村浮楠炲顢橀悢宄板帪闂傚倷鐒︾€笛呮崲閸岀偛绠犵€广儱妫涢悵鍫曟煛閸ャ儱鐏柍閿嬪笒闇夐柨婵嗘噺閸熺偤鏌熼姘卞ⅵ闁哄矉绻濆畷濂割敃閵忕媭娼婚梺缁樻尪閸婃牜鎹㈠┑瀣棃婵炴垶鑹鹃埅杈ㄧ箾閹寸偞灏紒澶屾暩閹广垹鈽夐姀鐘殿吅闂佺粯鍔曢悘姘跺闯椤斿墽纾藉ù锝呮惈閳诲牏绱掗悩宕囧⒌鐎殿喖顭烽幃銏㈠枈鏉堛劍娅栭梻浣虹《閸撴繈銆冮崨鏉戠劦妞ゆ帊鐒﹂崐鎰版寠閻斿憡鍙忔俊顖氱仢閻撴劙鏌嶉柨瀣瑨闂囧鏌ㄥ┑鍡欏妞ゃ儱顦湁婵犲﹤鍟扮粔娲煛鐏炵晫孝闁伙綇绻濋獮宥夘敊鐏忔牕寰嶉梺璇叉唉椤煤濡厧鍨濈€光偓閸曨偆鍙€婵犮垼鍩栭崝鏇綖閸涘瓨鐓冮柕澶堝劚鐢娀鏌熼鍡欏埌闁宠鍨堕獮濠囨煕婵炑冩噹缁躲倕霉閻樺樊鍎忛柣銈庡枟閵囧嫰寮介顫捕闂佺粯鎸诲ú鐔煎蓟閻斿吋鍊绘俊顖濇娴犙囨⒑闁偛鑻晶顖炴偨椤栨稑娴柨婵堝仜閳规垹鈧綆鍋呭▍婊堟⒑閸涘﹣绶遍柛鎾寸懇钘熸慨姗嗗厴閺€浠嬫煟濡櫣浠涢柡鍡忔櫊閺屾稓鈧綆鍋撻懓璺ㄢ偓瑙勬礈婵炩偓闁诡喒鏅濋幏鐘绘嚑椤掆偓閳ь剛鍋ゅ娲濞戣京鍔搁梺绋垮婢瑰棛妲愰弮鍫濆嵆闁靛繆妾ч幏缁樼箾鏉堝墽绉繛鍜冪秮婵″瓨绻濋崶銊у幈闂佽鍎抽顓犵不濡偐纾兼い鏃傛櫕閹冲洦顨ラ悙宸剶闁诡喒鏅涢蹇涱敊缁涘锛呴梻浣藉吹閸犳劗鍒掓惔銏℃珷婵°倕鍟弳婊勪繆閵堝懏鍣洪柛瀣€块弻锟犲炊閳轰焦鐏佺紓浣哄█缁犳牠寮婚悢琛″亾閻㈡鐒鹃柛鎾村▕閺屾稖绠涢敐鍛拫闂佸搫鏈惄顖氼嚕椤曗偓瀹曟帒顫濋鐘亾妤ｅ啯鈷戦梻鍫熺⊕閹兼劙鎮楀顐㈠祮鐎规洘妞介弫鎾绘偐閼碱剨绱叉繝鐢靛Т閿曘倝宕銈囩＜闁冲搫鎳忛埛鎺懨归敐鍛暈闁诡垰鐗撻弻锟犲醇椤愩垹鈷嬮梺璇″灠鐎氫即銆佸☉銏″€烽梻鍫熺〒閵堬附绻濈喊妯活潑闁割煈鍨崇槐鐐差吋婢跺﹦鐫勯梺鍓插亝缁诲嫰宕濋敃鈧—鍐Χ閸℃鐟ㄩ柣搴㈠嚬閸撴稓鍒掓繝姘亹缂備焦顭囬崢鐢告⒑鐟欏嫷鍟忛柛鐘崇墵閵嗗倹绺介崨濠勫幐闂佸憡绮堢粈浣规櫠椤栨粎纾肩紓浣诡焽缁犵偞淇婇銏犳殭闁宠棄顦埢搴ょ疀閺囩姴鏄ョ紓鍌氬€搁崐鐑芥嚄閼哥數绠鹃柍褜鍓涚槐鎺楁偐瀹曞洤鈪瑰銈嗘穿缂嶄礁鐣锋總绋垮嵆闁绘劕鎼弫瑙勭節閻㈤潧鈻堟繛浣冲吘娑樼暆閸曨偆顔囬梺鍛婂姦娴滅偟澹曢挊澹濆綊鏁愰崨顓ф闂佺瀛╅幐楣冨焵椤掑喚娼愭繛鍙夌矒瀵偅绻濆鍗炵ウ婵犮垼鍩栭崝鏇犵不閻熸噴褰掓晲閸涱喗鍠愭俊銈囧Т濞差厼顫忓ú顏勭闁肩⒈鍓欑敮銉╂⒑閸濄儱校妞ゃ劌鎳橀崺銏ゅ箻缂佹ê娈ゅ銈嗗笒閸婂鏁嶅┑鍥╃閺夊牆澧介幃鍏笺亜椤撶偟澧﹂柛鈹惧亾濡炪倖宸婚崑鎾绘煙閼恒儳鐭岄柛鎺撳浮瀵噣宕堕妷銈嗙潖闂備礁婀遍崕銈夊垂瑜版帗鍋╅柛婵嗗閺€浠嬫煟閹邦剙绾фい銉у仱閺岀喓浜搁弽銊︾彋閻庢鍣崑濠傜暦閸楃偐妲堟繛鍡樺灥楠炲牓姊虹拠鑼闁稿绋掗弲鑸电鐎ｎ偄鍓归梺闈涚墕椤︿即鎮￠弴銏＄厽闁哄啫鍊搁崢鎾煕濞嗗繐顏柟渚垮妽缁绘繈宕橀埞澶歌檸闁诲氦顫夊ú锕傚磻婵犲倻鏆﹂柣鏃傚帶閸ㄥ倹銇勯幇顒傗枌缂佺姵鎸搁～蹇涙惞閸︻厾锛滃┑顔筋殔濡瑩鎮剧捄琛℃斀闁宠棄妫楁禍婵嬫煟閻斿弶娅呮い鏇秮瀵濡烽妷鈺佹暪闂備礁鎼ú銊╁窗鎼淬垻顩峰┑鍌氭啞閸婄敻鏌涜箛鎿冩Ц濞存粓绠栧娲焻閻愯尪瀚板褎鎸抽弻鐔碱敍濮樺啿顏梺瀹狀嚙濮橈妇绮诲☉娆戠瘈闁告劏鏅滃鎴︽⒒閸屾瑨鍏岀紒顕呭灦閺佸绱掗崜褑妾搁柛娆忓暣婵℃挳宕掗悙鑼舵憰闂侀潧顧€婵″洭宕㈡禒瀣拺閻熸瑥瀚崝銈嗐亜閺囥劌寮鐐诧躬瀹曠喖顢涘☉姘妇闂備焦鎮堕崕婊堝礃閸欍儳纾鹃梺璇插椤旀牠宕抽鈧畷鎶芥晲閸涱垱娈鹃梺璇″灦閸嬪﹤危閸濆嫧鏀芥い鏃€顑欏鎰亜閵娿儻宸ユい顐㈢箻閹煎綊鎮烽弶娆惧殭闂備礁鎼ú銊╁窗閹扮増鍋熼柕濞у懐锛濋梺绋挎湰濮樸劌鐨紓鍌欐祰閸╂牠鎳濇ィ鍐炬晪闁挎繂娲︾€氭碍绻涢弶鎴剱妞ゎ偄绉瑰娲濞戞氨顔婃繝娈垮枤閸忔ê鐣烽姀銈呯妞ゆ棁袙閹锋椽鏌ｉ悩鍙夌闁逞屽墮绾绢參鍩€椤掆偓椤兘寮诲☉姘勃闁诡垎鍐╃槗婵犵妲呴崑鍛垝瀹€鍕厴闁硅揪闄勯崑鎰箾閸喎顕滄繛鍫熷缁辨挻鎷呮禒瀣懙濠电偠灏欓崰搴ㄦ偩閻戣棄绠ｉ柨鏇楀亾缂佺媴缍侀弻銊╁即濡も偓娴滃墽绱掗悙顒€鍔ょ紓宥咃躬瀵鍨鹃幇浣告倯闁硅偐琛ラ埀顒冨皺閸戝綊姊绘担鍛婃儓婵☆偅鐟ч崚鎺戠暆閸曨偆鍘撮梺纭呮彧闂勫嫰宕戦幇鐗堢厵缂備焦锚娣囶垰霉鐏忔牕浜鹃梻鍌氬€烽悞锕€顪冮崸妤€鍌ㄩ柣鎾冲濞戞鏃堝川椤斿墽鏆㈤梻鍌氬€烽悞锔锯偓绗涘懏宕查柛宀€鍋為崑瀣攽閻樺弶绁╅柡浣稿€块弻锝呂熼崗鍏兼瘎缂佺偓鍎抽妶鎼佸蓟閿濆憘鐔煎箰鎼达絽娑ф俊鐐€戦崕閬嶆偋閹捐钃熼柍銉ョ－閺嗗棝鏌嶈閸撶喎鐣锋导鏉戝唨妞ゆ挾鍋熼悾鍝勨攽閻樿宸ラ柛姘耿閹垽鎮滃Ο铏瑰酱闂備浇澹堟竟鍫ュ春閺嶎厼姹查弶鍫涘妿缁♀偓闂佹眹鍨藉褎绂掑鍫熺厽閹烘娊宕濇惔銊ョ闁圭儤鍩堥崥瀣煕閵夋垵鍟版禍浼存煟鎼达紕鐣柛搴ㄤ憾钘濇い鏍ㄤ緱閺€浼存⒒閸屾瑧顦﹂柟娴嬧偓瓒佹椽鏁冮崒姘€梺瑙勵問閸犳碍绋夊鍡欑闁瑰瓨鐟ラ悘顏堟煟閹惧瓨绀嬮柡宀€鍠栭獮鎴﹀箛椤掑倹顕楅梻浣告啞閺屻劎绮旇ぐ鎺戣摕婵炴垶鍩冮崑鎾绘晲閸℃鍙嗛梺纭呮珪閸旀绔熼弴銏″癄濠㈣绻傜紞濠囧极閹版澘宸濇い鏃囨閸撶敻姊洪崫銉ユ瀾闁诡喖鍊搁～蹇涙惞閸︻厾鐓撳┑鐐叉閸庢娊宕滈銏♀拺缂佸灏呴弨鑽ょ磼鐠囨彃鈧潡銆佸鑸垫櫜闁搞儯鍔岄悵鏉库攽閻愬瓨缍戞い鎴濇閿濈偛顓兼径瀣ф嫼闂傚倸鐗婄粙鎾剁不閸愭祴鏀芥い鏃€鍎抽崢瀵糕偓瑙勬磸閸ㄤ粙鐛鈧、娆戞喆閿濆棗顏归梻浣藉吹婵潙煤閻樿鐒垫い鎺嗗亾缁剧虎鍙冮崺鈧い鎺嗗亾妞ゎ厾鍏樺璇测槈濮橆偅鍕冮梺璇″瀻閸愨晝妲楀┑鐘殿暯濡插懘宕戦崨顖氬灊鐎光偓閸曨偆鍘撮梺纭呮彧闂勫嫰宕戦幇顓犵闁割偆鍠庨婊勭箾閸喎顥嬬紒杈ㄦ尰閹峰懏绂掔€ｎ亝鎳欐繝鐢靛仩鐏忔瑩宕版惔銊﹀仼闁绘垼妫勭粻锝夋煥閺囨浜剧紓浣哄缂嶄線寮婚妸鈺佸嵆婵°倐鍋撳ù婊冨⒔缁辨帡鎮欓鈧崝銈囩磽瀹ュ拑韬€殿喖顭烽崹楣冨箛娴ｅ憡鍊梺纭呭亹鐞涖儵鍩€椤掑啫鐨洪柛鎴濈秺濮婄粯鎷呴崨濠冨創濠碘槅鍋呴悷褔宕氶幒妤€绠婚悹鍥蔼閹芥洟姊虹紒妯荤叆闁告艾顑夊畷鎰磼濡湱绠氬銈嗙墬缁诲倿宕ヨぐ鎺撶厱婵☆垳绮崐鎰叏婵犲懏顏犵紒顔界懃閳诲酣骞嗚婢瑰姊绘担鐑樺殌闁硅绻濋獮鍐磼閻愬瓨娅滈梺缁樺姈缁佹挳寮ㄦ禒瀣€甸柨婵嗛娴滄粌霉濠婂嫷娈滈柡宀€鍠栭幊鏍煛閸曞﹤顦版穱濠囧箵閹烘挸娅ｅ銈庡幖濞差厼鐣峰鍡╂Ь缂佹儳褰炵划娆撳蓟濞戞矮娌柛鎾楀嫬娅橀梺鑽ゅУ閸旀帡宕￠幎钘夎摕婵炴垯鍨洪崑鎰偓瑙勬礀濞层倝鍩涘畝鍕拺閻犲洠鈧櫕娈梺鎼炲劀閸滀礁鏅梺璇叉唉椤煤閺嶎灐娲晝閳ь剟鍩㈤幘璇茬畾鐟滃寮ㄩ懞銉ｄ簻闁哄倹顑欏鐔访归悩宕囩煉闁哄本绋撻埀顒婄秵閸嬪懐浜告导瀛樼厪闁搞儜鍐句純婵犳鍠掗崑鎾绘⒑閹稿海鈽夐悗姘煎弮瀹曡櫕瀵肩€涙ǚ鎷洪柣鐘叉礌閳ь剝娅曢悘鍫熺節閳封偓閸℃ぅ鎾剁磼閸屾稑娴柡浣稿暣瀹曟帒鈽夊Ο鍏碱€嶆繝鐢靛О閸ㄧ厧鈻斿☉鈶┾偓锕傤敆閳ь剛鍙呭銈嗘尵閸犳挾寮ч埀顒勬⒑濮瑰洤鐏叉繛浣冲啯姣勯梻鍌欐祰濡椼劎绮堟笟鈧獮澶愭晸閻樿尙鐤勯梺闈浥堥弲婊堝磹婵犳碍鐓㈡俊顖欒濡插綊鏌ｆ惔顔煎⒋婵﹥妞藉畷銊︾節閸曘劍顫嶉梻浣瑰濞插繘宕曢棃娑氭殾闁挎繂鐗忛悿鈧┑鐐村灦閻熝囧储閸涘﹦绡€闁靛骏绲剧涵鐐亜閹存繃鍣归柍缁樻崌椤㈡瑩鎮欓鈧弸鎴︽⒑缂佹﹩娈旈柣妤€妫涚划顓烆潩閼哥數鍘辨繝鐢靛Т閸嬪棝鎮℃總鍛婄厸鐎光偓鐎ｎ剛鏆犻柧浼欑到閵嗘帒顫濋悡搴ｄ画缂佹鍨垮缁樻媴娓氼垳鍔稿銈嗗灥閹虫劗鍒掗弮鍫濈妞ゆ棁鍋愰崢鎾⒑绾懏褰ч梻鍕瀹曟劙鎮滈懞銉у幐婵犮垼娉涢鍛存倶閳轰急褰掓偐濞嗗繑澶勯柍閿嬪灴閺岀喖鎳栭埡浣风捕婵犲痉銈呅撳ǎ鍥э躬閹瑩骞嶉鍓у幆婵°倗濮烽崑娑㈠疮閹绢喖鏋侀柟鍓х帛閸嬫劙鏌熺紒妯虹瑨缂佷緡鍣ｅ缁樼瑹閳ь剙顭囪椤ㄣ儴绠涢弴鐕佹綗闂佸搫娲㈤崹褰掑磼閵娿儍褰掓偐瀹割喖鍓遍梺鎶芥敱閸ㄥ灝顫忓ú顏嶆晝闁挎繂娲犲Σ鍫ユ倵鐟欏嫭灏俊顐ｇ箞瀵鈽夊锝呬壕闁挎繂绨奸幃宥夋椤掑澧伴柍褜鍓氶鏍窗閺嶎厽鍋夊┑鍌滎焾缁犳牗绻濇繝鍌氭偐闁绘柨鍚嬮崵鍐煃閸濆嫸宸ラ柡鍜佸弮濮婂宕掑▎鎺戝帯濡炪値鍘奸悧蹇涘箲閵忋倕绠虫俊銈傚亾闁稿被鍔庨幉鍛婃償閵娿儳鐤勯梺闈涱煭缁犳垹娆㈤悙纰樺亾閸忓浜鹃梺閫炲苯澧板瑙勬礃缁虹晫绮欑捄銊╃崜闂備礁澹婇崑鍛矙閹寸偘绻嗛柤娴嬫櫇绾惧吋淇婇悜鍥╃暠闁硅櫕鍔楁竟鏇熺附缁嬭法楠囬梺鍓插亝缁嬫垶淇婇懖鈺冪＜婵°倓绀佸ù顕€鏌熼挊澶屽煟闁轰焦鍔栧鍕偓锝庡墮楠炴ɑ绻濋悽闈涗沪婵炲吋鐟╅、鏍幢濡炵粯鐎洪梺鎼炲労閸撴岸鎮″☉姗嗙唵閻犺桨璀﹀Σ娲煟椤撶喓鎳勯柟渚垮妽缁绘繈宕熼鐐殿偧闂備胶鎳撻崲鏌ュ箠閹邦喖鍨濋柣銏㈩暯閸嬫捇鏁愭惔婵堝嚬闂佷紮绲奸崡鍐差潖缂佹ɑ濯撮柛娑橈攻閸犳劖绻濆▓鍨珝婵炰匠鍛疾婵犵數濮撮敃銈夋偋閸℃瑧鐭嗛柛鈩冪⊕閻撴瑩鏌ｉ幋鐏活亪鎮樺澶嬬厸閻庯綆浜濋幑锝夋煃瑜滈崜娑㈠极婵犳艾纾诲┑鐘叉搐绾惧鏌涘☉妯兼憼闁稿骸瀛╅妵鍕冀閵婏妇娈ら梺鍝勬４闂勫嫰骞堥妸銉富閻犲洩寮撴竟鏇㈡⒒娴ｅ搫浠洪柛搴ｇ帛娣囧﹪宕堕鈧悞鍨亜閹烘埊鍔熺紒澶愭涧闇夋繝濠傛噹娴犙呯磼椤旇姤鐓ラ悡銈嗐亜韫囨挻鍣介柛妯圭矙濮婃椽鎮烽幍顔昏檸闂佸摜鍣ラ崑鍛村疾閸撲讲鍋撳☉娆欎緵婵炲牅绮欓弻锝夊箛椤掑倹鎲奸悗瑙勬礀閺堫剟銆冮妷鈺傚€烽柡澶嬪灦鐠囩偤鎮楀▓鍨珮闁告挾鍠庨悾宄邦煥閸♀晜鞋婵＄偑鍊ч懙褰掑疾閻樺樊娼栧┑鐘宠壘绾惧吋鎱ㄥ鍡楀幋闁稿鎸婚ˇ鐗堟償閿濆洨鍔跺┑鐐存尰閸╁啴宕戦幘鎼闁绘劕顕晶鍨亜閵忊剝绀嬪┑鈥崇埣瀹曞崬顪冮崜褏姊炬繝纰夌磿閸嬫垿宕愰弽顓炵鐟滃繒鍒掓繝姘闁绘鏁搁悞鍏肩節閵忥絽鐓愰柛鏃€鐗犻幃鈥斥枎閹炬潙鈧灚绻涢幋鐐垫噽闁绘帞鏅槐鎺楁偐椤旂厧濮﹂梺鍝勬湰閻╊垱淇婇崼鏇炲耿婵☆垳鈷堝Σ褰掓⒒娴ｅ憡鎯堝璺烘喘瀹曟粌鈹戦崱鈺佹闂佸憡娲﹂崢鎼佸磻閹剧粯鏅查幖瀛樼箘閸戠懓顪冮妶鍡樷拹婵炶尙鍠庨～蹇涙惞閸︻厾锛滃┑鈽嗗灣閸庣敻骞忔繝姘拺闁告稑顭悞濂告煕閺囥劌浜介柛銈冨€濆铏圭磼濮楀棛鍔风紓渚囧櫘閸ㄥ爼骞冮敓鐘插嵆闁靛骏绱曢崢鎼佹⒑閹肩偛鍔橀柛搴ら哺娣囧﹥绺介崨濠勫帗閻熸粍绮撳畷婊堝Ω瑜忕粈濠偯归敐鍛棌闁搞倖娲熼弻鐔虹磼閵忕姵鐏堝銈庡亜閹虫﹢寮诲澶嬬叆妞ゆ牗鐭竟鏇㈡⒒娴ｅ摜绉烘い銉︽尵閸掓帡顢涘鍕簥濠电偞鍨堕悷锔剧礊閸ヮ剚鐓曢柟鐐殔閸犳岸宕甸妶澶嬧拺闁煎鍊曡ⅴ闂佺顑嗛幑鍥蓟閵娾晛鍗抽柣鎰ゴ閸嬫捇宕妷褏锛滈梺鍐叉惈閹冲繘鎮￠悢闀愮箚闁靛牆鍊告禍楣冩⒑缂佹﹩娈旂紒缁樺笧閸掓帞绱掑Ο绋夸簼闂佸憡鍔忛弲婵嬪储閸楃偐鏀介柣鎰綑閻忋儳鈧娲﹂崜鐔奉嚕閹间焦鍋勯柧蹇撴贡閿涙粓姊洪柅鐐茶嫰婢у鈧娲栭妶鍛婁繆閻戣姤鏅滈柟顖嗗啰顓兼繝寰锋澘鈧鎱ㄩ悜钘夌；婵炴垯鍨洪崐鑸电節闂堟侗鍎愰柛濠傜埣閺屻倗鍠婇崡鐐插箣闂佺顑嗛幐楣冨箟閹绢喖绀嬫い鎺戝亞濡差剟姊绘笟鈧褔鎮ч崱娑樼疅闁斥晛鍟伴埞宥呪攽閻樺弶澶勯柛濠傤煼閺岋箑螣閻氬绀嗛梺闈浤涢崟顐ｇ€鹃梻濠庡亜濞诧妇绮欓幋婢囧矗婢跺牅绨婚梺瑙勬緲婢у酣骞冮懖鈺冪＜闁抽敮鍋撻柛瀣崌濮婄粯鎷呴崷顓熻弴闂佹悶鍔忓Λ鍕€﹂崶顏嶆Ъ缂備礁鍊圭敮鎺椻€﹂妸鈺佺妞ゅ繐妫涢悾鐐繆閻愵亜鈧牠宕濊瀵板﹪宕稿Δ鈧粻鐘绘煕閵夘喚鍘涙繛鍫滅矙閺岋綁骞囬澶婃婵犫拃鍛毈闁哄本鐩崺锛勨偓锝庡墰閻﹀牓鎮楃憴鍕８闁告梹鍨块妴浣割潨閳ь剟骞冮姀銏″仒闁炽儱鍘栨竟鏇烆渻閵堝棗绗掗悗姘煎弮閸╂盯骞嬮悩鐢碉紲濡炪倖鐗楃粙鎺旂矆閳ь剚绻濋埛鈧崘銊ч獓闂侀潧娲ょ€氫即寮崘顔肩＜婵犲﹤鎳愰悰銉╂⒒娓氣偓濞佳兠洪敃鍌氱婵炲棙鎸惧畵渚€鏌熼悜姗嗘當缂佺姴顭烽幃妤€鈽夊▎妯煎姺閻熸粎澧楅幃鍌氼潖婵犳艾纾兼繛鍡樺灥婵′粙姊虹拠鈥虫灈闁绘牜鍘ч悾鐑藉即閻斿摜绉堕梺闈涱煭闂勫嫰鎮甸悜鑺ョ厵闁稿繗鍋愰弳姗€鏌涢弬璺ㄧ伇缂侇喖鐗婂鍕箛椤撶姴骞堟繝鐢靛仦閸ㄥ爼鏁冮锕€绀夐柣鏃囨绾惧ジ鏌ｅΟ鍨惞闁伙絾妞介弻鐔碱敊缁涘鐤侀梺璇″枦濡嫰鍩㈤幘鑸靛磯闁靛鍎辨瓏闂傚倷鐒﹂惇褰掑春閸曨垰鍨傚ù鐓庣摠閸嬪鏌ｉ幘鍐茬槰婵炲吋鐗犻弻褑绠涘鍏肩秷闂佸搫妫欑划宥夊Φ閸曨垰绫嶉柍褜鍓熷畷鏇㈠箮閽樺妲柣蹇曞仧閻℃柨銆掓繝姘厪闁割偅绻堥妤€霉濠婂嫮鐭岀紒杈ㄥ笧缁辨帒螣閾忚鍎屾繝纰樷偓鍐茬骇闁告梹鐟╅悰顕€骞掑Δ鈧粻鐘碘偓瑙勬礀濞层倝寮搁弮鍫熺厵濡炲楠稿瓭濡炪倖鏌ㄧ换姗€銆佸▎鎾村仭濡绀侀ˉ姘舵⒒娴ｇ瓔娼愰柛搴ゆ珪閺呰埖鎯旈敐鍜佹闂佽姤锚椤ャ垼銇愰幒鎾存珳闂佸憡渚楅崣搴∥涘畝鍕拺缂佸鐏濋銏ゆ煕閺冣偓閻熲晠鐛崘銊庢棃宕橀鍡欐殽婵犵數鍋為崹鍫曟晪闂佽桨绶℃禍顏堝蓟閻斿吋鍊绘慨妤€妫欓悾鍓佺磽娴ｅ搫校闁烩晩鍨跺濠氭晲閸涘倹妫冮崺鈧い鎺戝閸嬪鏌涢幇闈涙灈缂佺媭鍨辩换娑橆啅椤旇崵鍑归梺鎶芥敱閸ㄥ灝顫忔繝姘唶婵﹩鍘介悵鏃堟⒑娴兼瑩妾紒顔芥崌瀵鈽夊Ο婊呭枔缁辨帒螣鐞涒€充壕闁归偊鍙庡▓浠嬫煟閹邦垰鐨虹紒鐘差煼閺屸剝鎷呯憴鍕３闂佽鍠掗弲娑㈡偩閻戣棄鐐婄憸宥囩不閻愮儤鈷掑ù锝囩摂閸ゆ瑩鏌涢幋鐘虫珪缂佽京鍋ゅ畷鍗炍熺喊杈ㄩ敜闂備胶绮崹褰掑疾椤愶箑鐭楅柡鍥╁枂娴滄粓鏌熼悜妯虹仴妞ゅ浚浜弻锝夊箻鐠虹儤鐎剧紓浣虹帛閻╊垶鐛€ｎ亖鏀介柛鈩冭壘閻撴﹢姊绘担鍛婃儓妞ゆ垵娲畷浼村箻閼告娼熼梺鍦劋濮婅崵澹曢崗闂寸箚妞ゆ牗绻傛禍褰掓煟閵堝懎顏柟顔筋殘閹叉挳宕熼鍌︾喘闂備礁鎲″褰掑垂閸ф违濞达絿纭跺Σ鍫熸叏濡も偓濡盯宕ｉ崱娑欌拺闁告稑锕ユ径鍕煕閹惧銆掗柡渚囧櫍瀹曞崬螣閼测晝妲囬梻浣圭湽閸ㄨ棄顭囪閺嗏晠姊绘担鑺ャ€冮柣鎺炵畵楠炲啴宕掑杈ㄦ闂佺鎻梽鍕磹閻戣姤鐓曟繝闈涙椤忊晠鏌ｆ惔顔煎籍婵﹥妞藉畷婊堝箵閹哄秶鍑规繝鐢靛仦瑜板啰绮旇ぐ鎺戞槬闁逞屽墯閵囧嫰骞掗幋顖氬闂佷紮绲块弫鎼佸焵椤掑喚娼愭繛鍙夌墵閹儲绺介幖鐐╁亾娴ｈ倽鏃€鎷呴悷閭︹偓鎾绘煟閻斿摜鎳冮悗姘煎枦閵囨劙濡搁埡鍌楁嫽闂佺鏈悷銊╁礂瀹€鈧槐鎺楊敋閸涱厾浠搁悗娈垮枛椤攱淇婇幖浣哥厸濞达絽褰ㄩ弴銏＄厽閹兼惌鍨崇粔鐢告煕閻樺磭澧卞瑙勬礉閵囨劙骞掗幘璺哄箞婵＄偑鍊ら崢浠嬪垂閸偆顩查柤鎭掑劤缁犻箖鏌涢锝囩煂闁活厽鐟╅弻鈥崇暆鐎ｎ剛袦濡ょ姷鍋涘ú顓€佸☉姗嗘僵閺夊牜鐓堥崵鍕節閻㈤潧浠滄い鏇ㄥ幗閹便劍瀵奸弶鎴濈€繛瀵稿Т椤戝懘鎷戦悢鍝ョ闁瑰瓨鐟ラ悘鈺冪磼椤愩垻效闁哄苯绉烽¨渚€鏌涢幘瀵告创鐎规洜澧楃换婵嬪磼閵堝懏鍊┑鐘灱濞夋稖鐧岄梺鎸庢礀閸婂綊鎮￠弴銏＄厸闁搞儯鍎辨俊濂告煟韫囥儳绡€闁哄矉绻濆畷銊╊敊閸撗呭帨闂備礁鎼張顒勬儎椤栫偛鐏抽柨鏇炲€哥粻锝嗙節闂堟稒宸濆ù婊庝簽缁辨捇宕掑▎鎰垫▊缂備浇顔愮换婵嗙暦閹惰姤鏅查柛婊€鐒︾紞搴ㄦ⒑閹呯妞ゎ偄顦遍埀顒佺瀹€鎼佸蓟瀹ュ唯闁靛濡囪ぐ褔姊虹紒妯肩闁搞劌纾Σ鎰板箻鐎涙ê顎撻梺鎯х箳閹虫挾绮敍鍕＝濞达絿鐡旈崵娆撴煕婵犲倹鍋ラ柕鍡曠椤繈鎳滈崹顐ｇ彸濠电姰鍨煎▔娑㈡晝閿曞偆鏁婇柟鐑樺焾濞撳鏌曢崼婵囶棡闁抽攱甯￠弻宥呯暋閹殿喖顣哄銈庡幖濞诧妇鎹㈠┑瀣倞闁靛鍨虹€氬ジ姊绘担鍛婅础妞ゎ厼鐗嗛湁闁绘垼妫勯悡鈥愁熆閼搁潧濮堥柛濠傜仛閹便劌螣閻撳骸浠樻繝鈷€鍕唉闁哄矉绲介埥澶愬础閻愬褰庢俊銈囧Х閸嬫稑煤椤撱垹绠栫憸鏂跨暦閻撳寒娼╂い鎾跺剱娴兼粌鈹戦悩鍨毄闁稿濞€楠炴捇顢旈崱娆戭槸闂侀€炲苯澧柕鍥у椤㈡洟濮€閳哄倵鏋呴柣搴ゎ潐濞叉﹢宕归崸妤€绠栭柍鍝勫暟绾惧吋淇婇婊冨付妤犵偛鐗撳娲偡閺夋寧鍊梺璇″灠閻倸鐣锋导鏉戝唨妞ゆ挾鍠庨埀顒€鐖奸弻銊╁籍閸喐娈伴梺绋款儐閹搁箖骞夐幘顔肩妞ゆ帒鍋嗗Σ鐗堢節閻㈤潧浠滅€殿喖鐖奸弫瀣渻閵堝骸骞栨繛娴嬫櫇缁鈽夊Ο閿嬵潔濠碘槅鍨辨竟鏇㈠疾閻樿钃熼柡鍥ュ灩闁卞洦绻濋棃娑欐悙缂佹劖鐩鐑樺濞嗘垹袦缂備胶濮甸悧鏇綖韫囨洜纾兼俊顖濐嚙椤庢捇姊洪幆褏绠抽柟铏尵缁參鏁撻悩鏂ユ嫼闂侀潻瀵岄崣搴ㄦ倿妤ｅ啯鐓欓柤鎭掑劤閻﹥銇勯弴顏嗙К妞わ箑婀遍埀顒冾潐濞叉﹢鏁冮姀銈冣偓浣糕枎閹炬潙鐧勬繝銏ｆ硾椤﹂亶寮ィ鍐┾拻闁稿本鑹鹃埀顒勵棑濞嗐垽鏁撻悩鑼厬闂婎偄娲﹂弻褏鎹㈤崱娑欑厱闁靛鍠栨晶顕€鏌ｉ鐕佹疁闁哄本鐩崺鍕礃椤忎礁顫岄梻浣瑰▕閺€閬嶅垂閸ф钃熸繛鎴炃氬Σ鍫熸叏濡も偓閻楀﹪寮悙顒傜瘈闁靛骏绲剧涵楣冩倵濮橆偄宓嗙€殿喛顕ч埥澶婎潨閸℃ê缂撻梻渚€鈧偛鑻晶鎵磼椤旂⒈鐓肩€殿喕绮欓、姗€鎮欓悽鍨瘒闂傚倷鐒﹂弸濂稿疾濞戙垹鐤い鎰╁€栭浠嬫煟閹邦厾銈撮柡鈧禒瀣厽闁规壆澧楀☉褍霉濠婂牏鐣洪柡宀嬬節瀹曟帒螖閳ь剚绂嶉悙顒傜瘈缁炬澘顦辩壕鍧楁煕鐎ｎ偄鐏寸€规洘鍔欏鍊燁檨婵炲吋鐗曢埞鎴︽偐鐎圭姴顥濋弶鈺傜箞閺岋絾鎯旈婊呅ｆ繛瀛樼矊閻栫厧鐣烽鐐插窛閻庢稒顭囬崢顏呯節閵忥絽鐓愮紒瀣墱缁牏鈧綆鈧垻鎳撻…銊╁礋椤撶姷鍘戦梻渚€娼уú銈団偓姘嵆閻涱喖螣閸忕厧纾柡澶屽仦婢瑰棝骞戦弴鐔虹瘈缁剧増锚婢ц尙鎲搁弶鍨殻闁炽儻绠撻幃婊堟寠婢跺孩鎲伴梻浣瑰缁诲倿藝娴兼潙鐤鹃柡灞诲劜閻撴洟鏌曟径瀣仴闁哥噥鍋嗙划濠氭晲閸涱亝鏂€闂佺粯蓱椤旀牠寮抽鐐寸厱闁规儳顕粻鐐搭殽閻愭彃鏆ｇ€规洘甯￠幃娆撳矗婢跺瑩姘舵⒒娴ｈ鐏遍柡鍛洴瀹曨垶骞嶉鐓幮氶梺閫炲苯澧存慨濠冩そ瀹曘劍绻濋崒姘兼綂闂備礁鎼幊蹇曞垝閹捐绠栭柣銏㈩焾鎯熼梺鍐叉惈閸婄敻骞忔繝姘拺缂佸瀵у﹢浼存煟閻旀潙濮傜€规洘顨呴悾婵嬪焵椤掑嫭鍎夋い蹇撶墱閺佸洭鏌ｉ幇鐗堟锭闁绘挾鍠栭幃妤冩喆閸曨剛顦ㄧ紓渚囧枛閻倿宕洪悙鍝勭闁绘﹩鍋勬禍楣冩煥濠靛棛鍑圭紒銊ュ悑娣囧﹤顔忛鐓庘拫濠殿喖锕ュ钘夌暦閵婏妇绡€闁稿本顕撮弴銏♀拺闁告縿鍎辨牎闂佺粯顨嗙划宥囩博閻旂厧鍗抽柣鏃囨閻﹀牆鈹戦鏂や緵闁告﹢绠栧畷銏ゆ偨閸涘ň鎷虹紒缁㈠幖閹峰顭囬幇鐗堢厱闁哄啯鎸鹃悾鐢碘偓瑙勬礋濞佳囧煝鎼淬劌绠荤紒顔款潐鐎氬ジ姊洪懡銈呮瀺闂傚嫬绉瑰畷鎰板即閵忕姷鍔﹀銈嗗笂閼宠埖鏅堕鍌滅＜鐎光偓閸愵喖鎽电紓浣虹帛缁诲牆鐣烽崼鏇椻偓鏍敄椤掆偓濞诧箓鎮￠弴銏＄厸闁搞儯鍎辨俊濂告煛鐎ｎ偆娲撮柡灞剧☉椤粓宕奸姀銏㈡婵?*/}
      <main className="custom-scrollbar relative flex-1 overflow-y-auto px-4 pb-8 pt-4 text-slate-800 md:px-8 md:pb-10 md:pt-8">
        <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageChange} />

        {/* Main Grid: 3 Columns based on image layout */}
        <div className="mx-auto grid w-full max-w-[1400px] grid-cols-1 items-start gap-6 lg:grid-cols-[1.3fr_1fr_350px]">
          
          {/* --- Left Column: Calendar & Countdowns --- */}
          <div className="flex h-full flex-col gap-6">
            {/* Calendar Card */}
            <div className="surface-card flex flex-col rounded-[2rem] p-6 md:p-7">
              <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-2">
                  <div>
                    <p className="editorial-kicker mb-2">Calendar</p>
                    <h2 className="text-lg font-bold text-slate-900">{monthCursor ? format(monthCursor, "M yyyy") : "..."}</h2>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
                  <button onClick={() => setMonthCursor(new Date(monthCursor!.getFullYear(), monthCursor!.getMonth() - 1, 1))} className="rounded-full border border-[rgba(148,163,184,0.2)] bg-white/70 px-3 py-1.5 transition hover:border-slate-300 hover:text-slate-900">上一月</button>
                  <button onClick={() => { const n = new Date(); setMonthCursor(n); setSelectedDay(format(n, "yyyy-MM-dd")); }} className="rounded-full bg-slate-900 px-3 py-1.5 text-white shadow-[0_14px_26px_rgba(15,23,42,0.12)] transition hover:-translate-y-0.5 hover:bg-slate-800">今天</button>
                  <button onClick={() => setMonthCursor(new Date(monthCursor!.getFullYear(), monthCursor!.getMonth() + 1, 1))} className="rounded-full border border-[rgba(148,163,184,0.2)] bg-white/70 px-3 py-1.5 transition hover:border-slate-300 hover:text-slate-900">下一月</button>
                </div>
              </header>
              
              <div className="grid grid-cols-7 mb-2">
                {["日", "一", "二", "三", "四", "五", "六"].map((w) => (<div key={w} className="text-center text-xs font-medium text-slate-400 pb-2">{w}</div>))}
              </div>
              
              <div className="grid grid-cols-7 gap-1 md:gap-2 flex-1">
                {calendarDays.map((d) => {
                  const key = format(d, "yyyy-MM-dd");
                  const isCurrentMonth = isSameMonth(d, monthCursor!);
                  // 闂傚倸鍊搁崐鎼佸磹閹间礁纾归柟闂寸绾惧綊鏌熼梻瀵割槮缁炬儳缍婇弻鐔兼⒒鐎靛壊妲紒鐐劤缂嶅﹪寮婚悢鍏尖拻閻庨潧澹婂Σ顔剧磼閻愵剙鍔ょ紓宥咃躬瀵鎮㈤崗灏栨嫽闁诲酣娼ф竟濠偽ｉ鍓х＜闁绘劦鍓欓崝銈囩磽瀹ュ拑韬€殿喖顭烽幃銏ゅ礂鐏忔牗瀚介梺璇查叄濞佳勭珶婵犲伣锝夘敊閸撗咃紲闂佺粯鍔﹂崜娆撳礉閵堝洨纾界€广儱鎷戦煬顒傗偓娈垮枛椤兘骞冮姀銈呯閻忓繑鐗楃€氫粙姊虹拠鏌ュ弰婵炰匠鍕彾濠电姴浼ｉ敐澶樻晩闁告挆鍜冪床闂備胶绮崝锕傚礈濞嗘挸绀夐柕鍫濇川绾剧晫鈧箍鍎遍幏鎴︾叕椤掑倵鍋撳▓鍨灈妞ゎ厾鍏橀獮鍐閵堝懐顦ч柣蹇撶箲閻楁鈧矮绮欏铏规嫚閺屻儱寮板┑鐐板尃閸曨厾褰炬繝鐢靛Т娴硷綁鏁愭径妯绘櫓闂佸憡鎸嗛崪鍐簥闂傚倷鑳剁划顖炲礉閿曞倸绀堟繛鍡樻尭缁€澶愭煏閸繃宸濈痪鍓ф櫕閳ь剙绠嶉崕閬嶅箯閹达妇鍙曟い鎺戝€甸崑鎾斥枔閸喗鐏堝銈庡幘閸忔﹢鐛崘顔碱潊闁靛牆鎳愰ˇ褔鏌ｈ箛鎾剁闁绘顨堥埀顒佺煯缁瑥顫忛搹瑙勫珰闁哄被鍎卞鏉库攽閻愭澘灏冮柛鏇ㄥ幘瑜扮偓绻濋悽闈浶㈠ù纭风秮閺佹劖寰勫Ο缁樻珦闂備礁鎲￠幐鍡涘椽閸愵亜绨ラ梻鍌氬€烽懗鍓佸垝椤栫偛绀夐柨鏇炲€哥粈鍫熺箾閸℃ɑ灏紒鈧径鎰厪闁割偅绻冨婵堢棯閸撗勬珪闁逞屽墮缁犲秹宕曢柆宥呯闁硅揪濡囬崣鏇熴亜閹烘垵鈧敻宕戦幘鏂ユ灁闁割煈鍠楅悘鍫濐渻閵堝骸骞橀柛蹇旓耿閻涱噣宕橀纰辨綂闂侀潧鐗嗛幊鎰八囪閺岋綀绠涢幘鍓侇唹闂佺粯顨嗛〃鍫ュ焵椤掍胶鐓紒顔界懃椤繘鎼圭憴鍕彴闂佸憡鐟ラˇ鏉跨暦閹惰姤鈷戦弶鐐村閸斿秹鏌熼鐓庘偓鍧楀垂妤ｅ啯鏅濋柛灞惧哺閸炲爼姊虹紒妯荤叆濠⒀冩捣缁顫濋鐘殿啎闁诲海鏁搁…鍫濈摥婵＄偑鍊栭崹闈浳涘┑瀣槬婵炴垯鍨圭粻锝夋煟濡吋鏆╅柨娑欑矒閺岋絾鎯旈婊呅ｉ梺绋款儐鐢€崇暦閺囥垹唯闁冲搫鍊婚崢閬嶆煙閼圭増褰х紒杈ㄦ礈缁寮婚妷锔惧帾闂佹悶鍎滈崘鍙ョ磾婵°倗濮烽崑娑㈩敄閸涙潙鐓橀柟杈剧畱缁犳稒銇勯幘瀵糕姇闁诲簼鍗冲濠氬磼濞嗘劗銈板銈嗘礃閻楃姴鐣烽幎绛嬫晬婵犲﹤瀚惔濠傗攽閻樼粯娑фい鎴濆暣閸┾偓妞ゆ垼娉曠粣鏃傗偓娈垮枟閹歌櫕鎱ㄩ埀顒勬煃閳轰礁鏆為柣婵囩墵濮婄粯绗熼埀顒勫焵椤掑倸浠滈柤娲诲灡閺呭爼骞橀鐣屽幍濡炪倖姊婚弲顐﹀箠閸曨厾纾肩紓浣诡焽缁犵偟鈧娲栭悥鍏间繆濮濆矈妲婚柣銏╁灡閸庢娊鍩為幋锔藉亹闁割煈鍋呭В鍕⒑缁嬫鐓柛銊ョ埣瀹曟椽鍩€椤掍降浜滈柟鐑樺灥椤忊晝鐥幆褜鐓奸柡宀€鍠栧畷婊嗩槾缂佲檧鍋撶紓鍌欐祰椤曆兾涘┑瀣摕闁绘棁娅ｇ壕鍏间繆椤栨繃顏犳い鎴濆€圭换婵嬪煕閳ь剚鎷呴崫銉ょ磿缂傚倷娴囨ご鍝ユ暜濡も偓椤洩绠涘☉妯溾晠鏌曟径娑氱暢闁谎傜劍娣囧﹪濡堕崶顬儵鏌涚€ｎ偆鈽夐摶鐐寸節婵犲倻鍚囬柛銉墮閽冪喖鏌曟径娑橆洭闁告ɑ鎹囧缁樻媴閸濄儰铏庡銈嗗灥濡繈宕哄☉銏犵闁哄啫鍊婚敍婊堟煛婢跺﹦澧戦柛鏂胯嫰闇夋い鏂款潟娴滄粓鏌曡箛濞惧亾閸愬弶鎳欓柣搴ゎ潐濞插繘宕濋幋锔衡偓浣割潨閳ь剟骞冮埡鍛闁绘劕妯婇崵娆撴⒒閸屾艾鈧悂宕愰悜鑺ュ殑闁割偅娲栫粻鐘绘煙閹冾暢濞戞挸绉堕埀顒€绠嶉崕閬嵥囬鐐插瀭闁稿本绮嶉崰鎰版煟濡も偓閻楀棛绮幒妤佺厽闁圭虎鍨崑鎾诲箛娴ｅ搫鏁搁梻浣稿悑閹倸顭囪閹便劑宕堕妸锝勭盎濡炪倖鍔戦崹娲吹閸ヮ剚鐓涚€光偓鐎ｎ剙鍩岄柧浼欑稻缁绘盯鎳犳０婵嗘闂佸搫鎳樻禍璺侯潖濞差亜宸濆┑鐘叉噹椤ユ繈姊虹涵鍛彧闁挎碍銇勯銏㈢缂佽鲸甯掕灒閻犲洤妯婇埀顒佹崌濮婃椽骞嗚缁犳娊鏌熼搹顐ｅ暗缂侇噮鍙冮弫鎾绘偐閺傘儲瀚奸梻浣告啞缁嬫垿鏁冮妷鈺佺厱闁归偊鍘剧粻楣冩煠绾板崬澧柡瀣洴閺屾洟宕遍弴鐙€妲銈庡亝缁诲啴鏁嶉幇顑芥斀闁搞儯鍔嶉悵婵嬫⒒閸屾瑨鍏岀紒顕呭灦瀹曟繆绠涘☉妯兼煣濠电姴锕ら悧濠囧磹鐠烘亽鈧帒顫濋敐鍛婵犳鍠栭敃銉ヮ渻閽樺）娑㈠礃閵娿垺顫嶅┑顔斤供閸擄箓寮抽锝囩瘈闁汇垽娼ф禒婊堟煟椤忓啫宓嗙€规洘绻冮幆鏃堝閵忋垹楠勯梻浣告惈濞层垽宕归搹鍏夊亾閻㈤潧孝妞ゎ叀娉曢幉鎾礋椤撶姷鏆ょ紓鍌氬€哥粔鎾晝椤忓嫷鍤曟い鎰剁畱缁犳盯鏌℃径濠勪虎闁兼澘鐏濋埞鎴炲箠闁稿﹥娲熷畷顖涘閺夋嚦褏鈧懓瀚竟瀣绩娴犲鐓熼柟閭﹀灠閻ㄦ椽鏌熼悾灞叫ョ紒杈ㄥ浮椤㈡瑦绺界粙鍨強闁诲氦顫夊ú姗€宕归崸妤冨祦婵せ鍋撻柟铏矒濡啫鈽夊Ο鐓庢惛婵犵數濮烽弫鍛婄箾閳ь剚绻涙担鍐叉祩閺佸嫰鏌涢埄鍐槈缁炬儳顭烽弻鏇熺箾閻愵剚鐝曢梺鎶芥敱鐢繝寮诲☉銏╂晝闁靛牆鎳忛悗濠氭⒑閹肩偛濡虹紒鑸靛哺瀵寮撮敍鍕澑闂侀潧锛忛崪鍐惞缂傚倸鍊烽懗鑸电箾閳ь剛绱掗悩宕囧⒌妤犵偛鍟抽妵鎰板箳閹寸姴鈧偤姊洪幖鐐插妧闁告洦鍋呴銈夋⒒娴ｅ憡鎯堟俊顐㈤叄瀹曟劕鈹戠€ｎ亞鐣哄┑掳鍊曢崯顖炲窗閸℃稒鐓曢柡鍥ュ妼婢х増銇勯敂鍝勫婵﹥妞藉畷銊︾節閸愶絾瀚婚梻浣藉吹閸熷潡寮查悩缁樺仒妞ゆ洍鍋撶€规洘锕㈤崺锟犲礃閻愵剛銈梻浣筋嚙閸戠晫绱為崱妯碱洸婵犲﹤鎳愰悳缁樼箾閹寸偟鎳呯紒鈾€鍋撻梻浣圭湽閸ㄨ棄顭囪閻☆參姊虹拠鎻掝劉闁告垵缍婂畷婊冣枎閹垮啯鏅梺鎸庣箓椤︿即骞嗛悙娣簻闁规壋鏅涢埀顒侇殜閹線宕奸妷锔规嫼濠殿喚鎳撳ú銈夋倶閸欏绠惧ù锝呭暱濞层倝鎮″┑瀣厱妞ゆ劑鍊曢弸鏃傜磼閻樺啿鍔ら棁澶愭煥濠靛棙鍣归柡鍡涗憾閺屾稑顫濋纰变邯閸┿儲寰勬繛銏㈠枛閺屻劎鈧綆鍋呭鎴︽⒒娴ｇ瓔鍤欓柛鎴犳櫕瀵板﹥绂掔€ｎ偄鈧埖鎱ㄥΟ鎸庣【闁汇倗鍋撶换娑㈠箣閻愬啯宀稿銊︾鐎ｎ亞顔婇梺瑙勫劶濡嫮澹曡ぐ鎺撶厸闁搞儯鍎遍悘鈺冪磼閻橀潧鈻堥柣鎿冨亰瀹曞爼濡歌婵洭姊虹粙娆惧剰闁稿﹤婀遍幑銏犫槈閵忕姷顓哄┑鐐叉缁绘帗绂掓ィ鍐┾拺缂佸灏呴崝鐔兼煛娴ｅ壊鐓肩€殿喖顭锋俊鎼佸Ψ閵忊剝鏉搁梻浣虹《閸撴繃绗熷Δ鍛劦妞ゆ帊绶″▓鏃堟婢跺绡€濠电姴鍊归崳鐟懊归悩璁虫喚闁哄矉绱曟禒锕傛倷椤掑偆妲归柣搴ゎ潐濞叉牕鐣烽鍐航闂備焦鍎崇换妤咁敋閺嶎厼纾跨€光偓閳ь剛妲愰幘璇茬＜婵炲棙鍔楅妶鐗堜繆閻愬瓨缍戦柟鑺ョ矒瀵偊顢欓崲澶嬫閸┾偓妞ゆ帒瀚ч埀顒婄畵瀹曞爼顢旈崱娆愭緫婵犵數鍋為崹鍫曗€﹂崒鐐茬厸闁告侗鍠氶崢顏呯節閵忥絽鐓愮紒瀣崌閹箖骞庨懞銉у幗閻熸粌鐬煎▎銏狀潩椤掑缍庣紓鍌欑劍钃卞┑顖涙尦閺屟嗙疀閹惧墎鏆涢梺閫炲苯澧柨鏇ㄤ邯瀵鏁撻悩鑼紲濠电偛妫欓崹褰掓偘閵忋倖鍊甸悷娆忓缁€鍐煕閵娿儲鍋ラ柣娑卞枛椤粓鍩€椤掑嫮宓侀柛銉ｅ妽婵挳鏌ｉ悢绋款棆婵¤缍佸濠氬磼濞嗘垹鐛㈠┑鐐板尃閸ャ劌浜遍梺绯曞墲閵囧倸鈽夊Ο婊勬瀹曟﹢顢旈崱娆愭闂傚倷绀佸﹢閬嶅磿閵堝鈧啴宕卞☉妯硷紮闂佸壊鐓堥崑鍛村矗韫囨柧绻嗘い鏍ㄧ矊鐢爼鎮介婵囩【妞ゎ叀鍎婚ˇ鎶芥煙閸涘﹤鈻曠€殿喖顭烽弫宥夊礋椤忓懎濯扮紓鍌欑劍缁嬫垿顢栭崨鏉戠闁割偅娲橀崐鐢告偡濞嗗繐顏紒鈧埀顒勬⒑缂佹澧柕鍫熸倐婵″瓨鎷呴懖婵囨⒐閹峰懘鎮烽柇锔瑰亾閹剧粯鈷戦柛娑橈功缁犳捇鎮楀鐓庡缂侇噮鍘奸～婵嬫嚋绾版ɑ瀚介梻浣侯焾閺堫剟鎮疯瀹曟繂顓兼径瀣幍濡炪倖妫侀崑鎰板春閿濆洠鍋撶憴鍕缂佽鍊块、妯荤附缁嬭法鍊為梺鍐叉惈閸熶即宕㈤鐐粹拻濞达絽鎲＄拹锟犳煕鎼存稑鈧繂鐣疯ぐ鎺撳亜闁绘挸楠搁崵鎴︽倵楠炲灝鍔氭い锔垮嵆閹繝寮撮悢铏诡啎闂佺懓鐡ㄧ换鍌炴嚋閻熸壋鏀芥い鏃囧Г閸婃劙鏌″畝瀣М闁诡喓鍨介幃鈩冩償濠靛棙鐎抽梻鍌欒兌缁垶骞愰崼鏇炵？闁汇垻顭堥拑鐔哥箾閹寸們姘ｉ崼銉︾厱婵°倕鍟禒婊呯磼閻樼儤鐝紒缁樼箞婵偓闁挎繂瀛╃紞鍫濃攽閻愭彃绾ч柣妤冨█閸ㄩ箖寮崼婵堫槰濡炪倖鏌ㄥΣ鍫ｎ樄闁哄本鐩獮鍥煛娴ｅ壊鐎抽梺璇″灣閸犳牕顫忕紒妯诲濞撴凹鍨抽崝绋库攽閻愬樊鍤熼柛蹇斆锝夘敃閿濆洨鐦堝┑顔矫畷顒傜矈閿曞倹鈷戦柛娑橈工婵倿鏌涢弬娆炬█鐎殿喖鎲￠幆鏃堝Ω閿旀儳骞嶉梻浣虹帛閸旓箓宕滃杈╃闁瑰鍋熺粻楣冩煕椤愶絿鈽夐柍褜鍓氬ú鐔煎灳閺冨牆绀冩い鏂挎瑜旈弻娑㈠焺閸愮偓鐣兼繛瀵稿帶濞差厼顫忛搹鍦煓闁圭楠搁弨顓烆渻閵堝棙鑲犻柛銉岛閸嬫捇寮介妸褏鐦堥梺鎼炲劀閸滀礁鏅ｆ繝鐢靛仩閹活亞寰婃禒瀣偍婵犲﹤鐗嗙粻顖滅磽娴ｈ鐒界紒鐘荤畺瀵爼宕煎┑鍡忔寖闂佸憡甯婇崡鎶藉蓟閻旂儤瀚氱憸蹇曞姬閳ь剟鎮楃憴鍕闁搞劌鐖奸獮鍐ㄢ枎閹存柨浜炬繛鎴烆仾椤忓嫷鍤曢柟绋挎捣缁♀偓闂佹眹鍨藉褍鐡梻浣侯焾閿曘倕锕㈤柆宥呯鐟滅増甯楅弲鎼佹煟濡櫣锛嶉柛姗€浜跺铏圭磼濮楀棛鍔稿銈嗘礃缁矂顢欒箛娑樜ㄩ柨鏃囨〃缁ㄥ姊洪悷鏉库挃闁稿鍔戝畷鎴﹀閳垛晛浜鹃悷娆忓缁€鈧悗瑙勬处閸撶喖宕洪姀鈩冨劅闁挎繂瀚崟鍐⒑缂佹ê濮﹂柛鎾磋壘閳绘捇鎮℃惔妯绘杸闂佺粯锚閻忔岸寮抽埡浣叉斀妞ゆ梹鍎抽崢瀵糕偓娈垮櫘閸嬪﹤鐣烽妸锔剧瘈闁告劑鍔屾导搴ㄦ⒒娴ｅ憡鎯堟い锔垮嵆瀹曢潧顫濋悙鎴掓睏闂佸湱鍎ら崹褰掓晬濠婂牊鈷戠紓浣姑慨鍥┾偓娈垮枛閻栧ジ骞冨Δ鍜佹晢闁告洦鍏橀幏娲⒑閸涘﹦鈽夐柨鏇樺€栭幈銊╂晝閸屾稓鍘遍梺缁樕戦崜姘枔濠婂牊鐓欐い鏇炴缁♀偓婵犵绱曢崗姗€寮崒鐐茬鐟滃繐危閸ヮ剚鈷掗柛灞捐壘閳ь剚鎮傞幃褎绻濋崟顓犵厯闂佸湱鍎ら¨鍌涘緞閹邦厼鈧鈧懓澹婇崰姘跺船閻㈠憡鐓熼柣妯哄级閹牓鏌熺喊鍗炰喊妞ゃ垺妫冮、姗€濮€閿涘嫬骞愰梺璇茬箳閸嬫稒鏅堕挊澹濇椽骞橀鐣屽幐婵炶揪绲块幊鎾存叏閸儲鐓欐い鏍ㄧ⊕椤ュ牓鏌涢埡浣割伃鐎规洘锕㈤、鏃堝礃椤垶顥＄紓鍌氬€搁崐鎼佸磹閹间礁纾圭€瑰嫭鍣磋ぐ鎺戠倞闁靛绲肩划鎾绘⒑瑜版帗锛熺紒鈧担铏逛笉濞寸厧鐡ㄩ悡鐘测攽椤旇棄濮囬柍褜鍓氶〃鍫㈠垝婵犳艾绫嶉柛顐ゅ枔閸樹粙姊洪崫鍕殭闁稿﹤鎽滈弫顕€宕奸弴鐔哄幗闂佸綊鍋婇崜銊╁礉閻斿吋鐓欓柟缁樺笚閸熺偤鏌熼娑欘棃濠碘剝鎮傞弫鍐焵椤掑嫬鐒垫い鎺嗗亾闁绘牕銈稿璇测槈閵忊晜鏅濋梺鎸庣箓濞层劑顢橀悡搴樻斀闁绘劕鐡ㄧ亸顓熴亜椤撶姴鍘寸€殿喖顭峰鎾閻樿鏁规繝鐢靛█濞佳囶敄閹版澘鐒垫い鎺嶇贰濞堟洘銇勯妸锝呭姦闁诡喗鐟﹀蹇涘箲閹般劌浜鹃柛褎顨嗛悡娑㈡倶閻愭彃鈷旀い顒冨亹缁辨帡鎮╁畷鍥ㄥ垱閻庢鍣崳锝夌嵁濮椻偓瀹曟寰勬繝浣割棜闂備胶顫嬮崟鍨暦闂佺粯鎸婚悷锕傚Φ閸曨垰绫嶉柛銉ㄦ硾濞堫參鎮楃憴鍕碍婵☆偅鐟╂俊鐢稿礋椤栨凹娼婇梺鎸庣☉鐎氼參宕虫导瀛樷拺闁告繂瀚～锕傛煕閺冣偓閸ㄥ潡濡存担绯曟婵妫欓崓闈涱渻閵堝棗濮傞柛鈺佸铻炴繝濠傜墛閳锋帡鏌涚仦鍓ф噮闁告柨绉归幃妤冪箔濞戞ɑ鍣虹€规洘鐓￠弻娑氫沪閸欍儳绻佸┑鐐茬墔缁瑩寮婚悢鍏尖拻閻庨潧澹婂Σ顕€姊洪崨濠傜仼濠电偐鍋撻梺鍝勭焿缂嶄礁顕ｉ鍕瀭妞ゆ棁妫勯埀顒夊灦濮婅櫣绱掑Ο璇查瀺闂佺儵鏅╅崹璺侯嚕鐠囨祴妲堟俊顖炴敱椤秹姊洪崨濠庢畼闁稿鍋ら幃姗€骞樼紒妯锋嫼濠电偠灏褔鐛Δ鍛仺妞ゆ牓鍊楃弧鈧悗娈垮枛椤兘宕归幆褏鏆﹂柛銉ｅ妽閻ｇ兘姊虹拠鎻掑毐缂傚秴妫濆畷婊冣槈濠ф儳寰嶉梻鍌氬€搁崐宄懊归崶褜娴栭柕濞炬櫆閸婂潡鏌ㄩ弴鐐测偓鍝ョ矆婢跺绠鹃柛鈩冾殘缁犳娊鏌￠崱顓犵暤闁哄本娲樼换娑㈡倷椤掍胶褰呯紓鍌欒兌鐎氬繘宕熼鐙€鍟庨梻浣虹《閸撴繈銆冮崨顖滅闁哄稁鍋嗙壕濂稿级閸稑濡介柣鎾卞劦閺屽秶鎲撮崟顐や桓濡ょ姷鍋涢敃顏堝蓟濞戞瑧绡€闁告劗鍋撻悾鐑芥⒑闁稓鈹掗柛鏃€鍨块獮鍐煥閸喎鐧勬繝銏ｆ硾閻妲愰柆宥嗏拻濞达綀娅ｇ敮娑㈡煕閺冣偓閻楁绮嬪鍡欘浄閻庯綆浜為崝锕€顪冮妶鍡楀潑闁稿鎹囬弻娑㈡偆娴ｅ摜浠梺鐟扮畭閸ㄥ綊鍩為幋鐘亾閿濆簼绨介柨娑欑矒濮婃椽妫冨☉姘暫濠碘槅鍋呯粙鎾跺垝濞嗘劖濯撮柧蹇撴贡閿涙繈姊虹粙鎸庢拱闁煎綊绠栭崺鈧い鎺戝€搁崢鎾煙椤旀儳浠遍柡浣稿暣瀹曟帒顪冪拠韫闂佹寧娲栭崐鎼佹倷婵犲啨浜滈柟鍝勭Ф椤︼箑霉閻欌偓閸欏啴骞冨畡閭︾叆闁告侗鍙庨弳顓㈡煟閵忊晛鐏℃い銊ワ躬楠炲啴鏁撻悩鑼槰濡炪倕绻愰幊搴ㄥ几閹存績鏀介柣妯款嚋瀹搞儵鏌ｅΔ鈧Λ娑氬垝閸儱閱囬柣鏃囨椤旀洟姊虹化鏇炲⒉閽冮亶鎮樿箛瀣闁哄苯绉烽¨渚€鏌涢幘鍗炲缂侇喖顭烽獮妯虹暦閸ャ劍顔曢梻浣稿閸嬪懎煤閿曞倸鏋侀柛灞惧閸嬫捇鐛崹顔煎濠碘槅鍋勯惌鍌氼嚕缁嬭法鏆嗛柛鏇ㄥ厴閹峰姊虹粙鎸庢拱闁荤喆鍔戝畷妤€鐣濋崟顒傚幈闁诲函绲婚崝灞炬叏閸屾壕鍋撶憴鍕婵炶尙鍠栭獮濠囨晸閻樺弬褔鏌涢妷顖氼洭闁荤喐绻堝缁樻媴缁涘缍堥梺绋块绾绢厽绔熼弴銏╂晣闁靛繒濮垫潏鍫ユ⒑閹稿孩纾甸柛瀣崌閺屽秶鎲撮崟顐や紝閻庤娲樼敮鎺椻€﹂妸锔藉劅闁挎繂鎳庢瓏闂傚倷绀侀幗婊堝磿閹版澘鍨傞悹杞拌濞兼牗绻涘顔荤凹妞ゃ儱鐗婄换娑㈠箣濠靛牞绱炵紒缁㈠幐閸嬫捇姊虹拠鏌ヮ€楃紒鐘茬Ч瀹曟洟宕￠悘缁樻そ婵¤埖寰勬繝鍕毎闂備胶绮崝妤呭磿閵堝鐓曢柟鐑橆殕閻撴洟鎮橀悙鏉戠濠㈣锕㈤弻宥堫檨闁告挻宀搁獮鍐磼濮樿鲸娈鹃梺褰掑亰閸欏骸危瑜版帒绠规繛锝庡墮閻掓椽鏌涚€ｃ劌濮傛慨濠呮閹瑰嫰濡搁妷锔句簴濠电姵顔栭崰鏍敋椤撶姴鍨濋柛顐犲劚闁卞洭鏌ｉ弮鍥仩妞ゆ梹娲熷铏瑰寲閺囩偛鈷夐梺鎸庡哺閺岋綀绠涙繝鍐╃彋闂佸搫鐭夌紞渚€銆佸鈧幃銏ゆ倻濡儤鐝ｉ梻鍌欑窔濞佳兾涘▎鎴炴殰闁圭儤顨愮紞鏍ㄧ節闂堟侗鍎愰柡鍛叀閺屾稑鈽夐崡鐐差潻濡炪們鍎插畝绋款潖閾忚瀚氶柟缁樺俯閸斿顪冮妶鍡樷拹闁绘濮撮悾鐑藉箮缁涘鏅梺閫炲苯澧柣锝囧厴楠炲鎮欓悽鐢垫闂備胶顭堥張顒傚垝瀹ュ應鏋斿Δ锝呭暞閳锋垿鏌涢敂璇插箹闁告柨顑夐弻娑㈠Ω瑜嶉弸搴ㄥ础闁秵鐓曟い鎰Т閸旀粓鏌ｉ幘瀵搞€掗柍褜鍓欑粻宥夊磿鏉堚晜宕查柟鎷屽焽閳ь剙鎳橀、妤呭礋椤掑倸骞楅梻浣哥枃濡椼劎娆㈠璺虹煑闁告洦鍓氶崣蹇撯攽閻樻彃顏悽顖涚〒缁辨帞绱掑Ο鑲╃暫闂佽鍨卞Λ鍐垂妤ｅ啯鍤戞い鎺戝€归弲銊︾節閻㈤潧啸闁轰焦鎮傚畷鎴︽偐濞茬粯鏅┑鐘诧工閹虫劖绋夊澶嬬厵闁硅鍔曢崥鍦偓瑙勬尫缁舵岸寮婚悢鍏肩劷闁挎洍鍋撴鐐搭焽缁辨帡鍩﹂埀顒勫磻閹惧绡€婵炲牆鐏濋弸鐔兼煥閺囨娅婄€规洘绮撻幃銏ゆ嚃閻戞娲撮柟顔界矒閹崇偤濡烽姀鈥愁伖闂傚倷绀侀幉锛勭矙閹达附鏅濋柨鏂垮⒔绾捐姤鎱ㄥΟ鍨厫闁绘挻娲熼獮鏍ㄦ綇閸撗咃紵闂佹寧绋戠粔鎾€︾捄銊﹀枂闁告洦鍓涢ˇ銊х磽娴ｈ姤銆冪紒顔界懃閻ｇ兘濡搁敂鍓х槇闂佺鏈悷銉р偓鍨叀濮婂宕掑▎鎴濆闂佽鍠栭悥鐓庣暦閺囩儐鐓ラ柛顐ｇ箘椤︺劌顪冮妶鍛闁绘绻愰悾宄邦煥閸愶絾鏂€闂佹寧绋戠€氼剚绂嶆總鍛婄厱濠电姴鍟悘瀵糕偓瑙勬礃濞茬喖鐛惔銊﹀癄濠㈣泛鐭夌槐閬嶆⒒娓氣偓濞佳囨偋閸℃蛋鍥敍閻愭潙鐝旈梺缁樻煥閸氬鎮″☉銏＄厱闁靛绲介崝姘舵煟韫囧﹥娅婇柡宀嬬秮楠炲洭顢楁繝鍌氼潬闂備胶顢婄亸娆撯€﹂崼銉晣闁稿繒鍘х欢鐐翠繆椤栨粎甯涙繛鍛娣囧﹪鎮欓鍕ㄥ亾閺嶎厼绠板Δ锝呭暙闂傤垶鏌曟径鍫濆姉闁哄鏌ㄩ湁闁绘ê妯婇崕鎰版煟閹捐泛鏋涢柡宀€鍠栭弻鍥晝閳ь剚鏅堕鍓х＜闁绘瑦鐟ュú锕傛偂閺囥垺鐓熸俊顖濐嚙閻忓洭鏌熸潏鍓х暠濡楀懘姊洪崨濠冨闁搞劋鍗抽敐鐐哄川鐎涙鍙嗗┑鐐村灦閿氭い蹇ｄ邯閺屾盯鏁愰崟顐㈢ギ闂佽鍠楅〃鍫ュ箟閹绢喖绀嬫い鎺戝亞濡茬増淇婇悙顏勨偓鎴﹀礉瀹€鍕櫇妞ゅ繐鐗忓畵浣糕攽閻樺弶鎼愰柛鎰ㄥ亾婵＄偑鍊栭幐楣冨磻閻旂厧鍌ㄩ柟缁㈠枟閳锋垿鎮归崶锝傚亾瀹曞洠鍋撴繝姘厱閻忕偞鍎抽崵顒佷繆椤愶絿鐭掓慨濠傤煼瀹曟帒鈻庨幇顔哄仒婵＄偑鍊栧ú姗€鎮ч悩鑼殾閻熸瑥瀚崕鐔兼煏婵炲灝鍔ら柛鏃撶畱椤啴濡堕崱妤冪懆闁诲孩鍑归崜娑氭閹烘鐓涘ù鐓庡船缂嶅﹪骞冮埡渚囧晠妞ゆ梻鍘ф竟澶愭⒒娴ｈ櫣甯涢柟鎼佺畺瀹曚即寮介鐐舵憰闂佺粯鏌ㄩ崥瀣倿娴犲鐓ラ柡鍥殔娴滅偓绻濋埛鈧仦鑺ョ亾缂備浇椴哥敮锟犲箖椤忓嫧鏋庨煫鍥ㄦ煥椤︹晠姊虹紒妯诲鞍婵炶尙鍠栧濠氬Ω閵夈垺鏂€闂佺硶鍓濋敋婵炲憞鍛＝濞达絽澹婂Σ瑙勪繆閻愭壆鐭欑€殿喖顭烽弫宥夊礋椤忓懎濯伴梺鑽ゅТ濞诧箒銇愰崘顕嗙稏闁搞儺鍓氶崐鍨箾閸繄浠㈤柡瀣枛閺岀喖宕ㄦ繝鍌楁灆闂侀潧妫旂欢姘嚕椤曗偓瀹曠厧鈹戦崱姘ｅ亾閸喒鏀介柣鎰级椤ョ偤鏌涢弮鈧悧鐘汇€佸▎鎾崇缂備焦菤閹峰姊虹粙鎸庢拱闁荤喆鍔戝畷妤€鐣濋埀顒勬儉椤忓牜鏁囬柣鎰版涧閻撶喖鎮楀▓鍨珮闁告挻姘ㄧ划顓㈡偄閻撳海鍔﹀銈嗗坊閸嬫捇鏌ｉ敐鍥у幋妤犵偛顑夐弫鍐焵椤掑倻涓嶅┑鐘崇閻撴瑥螞妫颁浇鍏岄柛鏂跨Ч閹妫冨☉姘卞姱濠殿喖锕ュ钘壩涢崘銊㈡婵﹩鍓﹂弳顐ｇ節绾版ɑ顫婇柛瀣嚇閵嗗啴宕奸姀鐘茬亰濡炪倖鎸堕崹鍦閸忚偐绡€濠电姴鍊归崳浠嬫煥濞戞瑧鐭掗柡宀嬬秮閹晜娼忛埡濠冃滄繝鐢靛Л閸嬫捇寮堕崼姘珔濠殿噮鍓熼弻宥堫檨闁告挾鍠栭獮鍐ㄎ旈崘鈺佹瀭闂佸憡娲﹂崜娆撍囬埡鍛拺闁硅偐鍋涙俊鍧楁煛娴ｅ憡鎲搁柛鎺撳笧閹风姴霉鐎ｎ偒娼旀繝纰樻閸ㄥ爼寮ㄩ柆宥忕稏鐎广儱鎳夐弨浠嬫煟閹邦剙绾фい銉у仱閺屾盯濡歌閺嗩剟鏌ｅ☉鍗炴珝鐎规洖銈告俊鐑芥晜鐟欏嫬顏烘繝鐢靛仩閹活亞绱為埀顒佺箾閸滃啰鎮奸柡渚囧枛閳藉濮€閿涘嫬寮虫繝娈垮枟椤牓宕洪弽顓熷亗闁哄洢鍨洪悡鐔兼煛閸愩劎澧涢柡渚€浜堕弻娑氣偓锝冨妼閸斻倝鏌嶈閸撴繈锝炴径濞掓椽鏁冮崒姘憋紱婵犵數濮村ú銈囩不閸︻厽鍠愰柣妤€鐗嗙粭鎺旂磼閳ь剟宕掑鑲╁數闁荤姾娅ｇ亸銊ヮ潖濡も偓椤法鎲撮崟顒傤槬闂佸疇顫夐崹鍧楀箖濞嗘挻鍤戞い鎺嗗亾妞わ絾妞藉铏规嫚閼碱剛顔夌紓浣筋嚙閸婂潡宕洪姀鐙€鍚嬮柛婊€鐒﹀娲⒑闁偛鑻晶瀵糕偓娈垮枦椤曆囧煡婢跺娼╅柨婵嗘噸婢规洟姊洪幐搴ｇ畵缂併劏鍋愰懞杈ㄧ附閸涘﹦鍘遍梺鎸庣箓鐎氼噣鎯屽▎鎾寸厸鐎光偓閳ь剟宕伴弽顓熷仒妞ゆ洍鍋撶€规洖缍婇、娆撳矗閵夛箑浜濋梻鍌氬€风粈渚€鎮块崶顒婄稏濠㈣埖鍔曢崹鍌炴煕椤垵鏋ら柡鍡畵濮婃椽顢楅埀顒傜矓閹绢喗鍋傛繛鎴欏灪閻撴洟鎮橀悙鏉戠濠㈣锕㈤弻娑樜熼悡搴濈捕闂佸疇顫夐崹鍧楀极瀹ュ绀嬫い鎰ㄥ墲濠⑩偓闂傚倷鑳堕…鍫ユ晝閵夆晜鍋嬫繝濠傜墕閺嬩焦銇勯弴妤€浜惧Δ鐘靛仦鐢帟鐏冮梺閫炲苯澧板瑙勬礋閹兘骞嶉搹顐ｆ澑闂備胶绮敋闁汇倕娲︾粩鐔肺熺紒妯哄伎闂佽崵鍠愬妯肩棯瑜旈弻鏇㈠炊瑜嶉顓燁殽閻愬弶鍠樼€规洖銈稿鎾偆娴ｆ彃浜剧€广儱顦伴埛鎴︽煙閹澘袚闁轰線浜堕幃浠嬵敍濞戞ɑ璇炴繝纰樺墲閹告娊鐛幒妤€绠ｆい鎾跺枎閸忓﹪姊绘担鐟邦嚋缂佽鍊块獮濠傤吋閸℃瑧褰鹃梺鍝勬川閸犳挾寮ч埀顒勬⒑濮瑰洤鐏叉繛浣冲嫮顩烽柟鐑橆殕閻撴洟鏌″搴′簻闁宠鐗忛埀顒冾潐濞叉牠鎮ラ崗闂寸箚闁归棿绀佸敮闂侀潧鐗嗗ú銊х矓閸ф鈷掗柛灞捐壘閳ь剛鍏橀幊妤呭礈娴ｇ懓鍘归梺鍓插亝濞叉牜绮堥崼鐔虹瘈闂傚牊渚楅崕鎰版煙閸欏鑰块柟顔筋殜閺佹劖鎯旈埄鍐邯闂備胶绮崝鏇㈡晝閵夆晛桅闁告洦鍨扮粻鎶芥煙閹碱厼骞楅弫鍫ユ⒒娴ｅ憡鎯堥柟宄邦儔瀹曟粌鈻庨幘宕囧幋闂佺鎻梽鍕磻閹扮増鍋ｉ柛銉ユ搐閸熲晝妲愰敐澶嬧拻濞达絽鎲￠幉绋库攽椤旂偓鏆柟铏箞楠炴垿骞囬鑽ょ秿婵犵數濮烽弫鍛婃叏閹绢喗鏅濋柕鍫濐槹閸嬪鈹戦悩鍙夋悙闁绘挻娲熼弻鐔衡偓鐢殿焾鍟哥紒鐐劤閵堟悂骞冨Δ鍛櫜閹肩补鈧磭顔戠紓浣鸿檸閸樺吋鏅舵惔锝嗩潟闁圭儤顨嗛崑鎰版煣韫囷絽浜栧ù鐘灲濮婃椽宕崟顒佹嫳缂備礁顑嗛幑鍥春閳ь剚銇勯幒鎴姛缂佸鏁婚弻娑氣偓锝庝簻椤忣亪鏌熸笟鍨鐎垫澘瀚禒锔剧矙婢剁顥氭繝鐢靛仜閻楀棝鎮樺┑瀣辈婵炲棙鎸婚悡鏇㈡煏婢跺鐏ラ柟鍐插閹便劑鏁傞幋鎺旂畾闂佺粯鍔︽禍婊堝焵椤掍胶澧遍柡渚囧枟缁绘繈宕堕妸銉︾暠闂備礁鎲￠幐椋庣矆娴ｈ鍙忔い鎺戝閻撳啰鎲稿鍫濈闁绘柨顨庡鏍煕濠靛棗鐝旂憸鏂跨暦閹偊妲炬繛瀵稿帶閻楀棝鍩為幋锔藉€烽柡澶婄仢閻ㄧ喖姊洪崨濠傚Е濞存粍绻堥獮濠囧礃椤旇В鎷婚梺绋挎湰閼归箖鍩€椤掑倸鍘撮柟铏殜瀹曞ジ寮村璇蹭壕闁挎洖鍊搁柋鍥煏婢舵盯妾繛鍛喘濮婃椽妫冨ù銉ョ墦瀵煡顢旈崱娆戭槸闂佸搫璇炲畝鈧崬鐢告⒑閸忓吋鍊愭繛浣冲嫭鍙忛柛銉㈡櫇绾惧ジ鏌嶈閸撶喎鐣烽崡鐑嗘富缂備焦蓱閺夋悂姊绘担铏瑰笡闁挎氨鈧鍠栭悥濂哥嵁閺嶎厼绠涙い鏂垮⒔閿涙粓姊洪柅鐐茶嫰婢у鈧娲樼敮锟犲箖濞嗘垵鍨濋悷娆忓椤忔椽姊婚崒娆掑厡妞ゎ厼鐗撳鐢割敆閸曨偆顦╅悷婊呭鐢帡宕ヨぐ鎺撶厽闁哄啫娲﹂鐘电棯閹佸仮闁哄矉绲借灒闁告繂瀚В鎰版⒑閸涘﹦绠橀柛搴涘€濋獮鍫ュΩ閿斿墽鐦堥梺鍛婂姀閺傚倹绂掗姀銈嗗€甸悷娆忓婢跺嫰鏌涚€ｎ亷宸ラ柣锝囧厴閹垻鍠婃潏銊︽珨闂備礁鎲℃笟妤呭窗濞戙垹鐤剧憸鏂款潖婵犳艾纾兼繛鍡樺笒閸樷€愁渻閵堝骸骞栭柣妤€锕妴鍐Ψ閳轰胶顔愭繛杈剧到閹芥粓顢欓幇顒夋富闁靛牆妫楁慨鍌炴煕鎼淬倖鐝紒鍌氱Ч閺屽棗顓奸崱蹇斿濠电偠鎻徊鍧楀磿閵堝鍚归柍褜鍓欓—鍐Χ閸℃ê顦╅梺鍛娒肩划娆撶嵁閸儱惟闁挎梻绮晥闂佺鍋愮悰銉ノｉ崨顓囨稑顭ㄩ崟顓犵槇闂傚倸鐗婄粙鎴﹀焵椤掆偓椤兘鍨鹃敃鍌氶唶闁靛繈鍨洪敍蹇涙偡濠婂嫭顥堢€殿喛顕ч埥澶愬閳哄倹娅囬梻浣瑰缁诲倸煤閻樺弬锝夊醇閻旇櫣鐦堢紒鐐緲椤﹁京澹曢崸妤佺厸闁告粈绀佹禍浼存煕閳规儳浜炬俊鐐€栫敮鎺楀窗濮橆剦鐒介柟閭﹀幘缁犻箖鏌涘▎蹇ｆШ濠⒀呮暬閺岀喖顢涘鍏夹х紓浣芥閺咁偆鍒掑▎鎴炲磯闁靛鍎辫婵犵绱曢崑鎴﹀磹閺嶎偅鏆滈柟鐑橆殔缁愭鎱ㄥ鍡楀⒒闁绘帊绮欓弻鐔兼焽閿曗偓楠炴绱掗悩鑽ょ暫闁哄本绋戦埢搴ょ疀閿濆棌鏋旈梻浣虹帛鐢﹦鍒掑▎鎾宠摕闁斥晛鍟伴悷褰掓煕閵夋垵瀚ぐ搴繆閵堝洤啸闁稿鍋熼弫顕€骞掗弴鐘辩胺闂傚倷绶氶埀顒傚仜閼活垱鏅堕幘顔界厵妞ゆ柨鍘滈崑鎾诲棘閵夛附鏉搁梺璇插嚱缂嶅棙绂嶉悙渚晩闁归偊鍏橀弨浠嬫煟閹存繃宸濈紒澶屾暬閺屾盯骞樼€靛憡鍣繛锝呮搐閿曨亪骞婇弽顓炵厸闁告劦浜风槐鏌ユ⒒娴ｈ櫣甯涢柣鐔村劦楠炲﹪骞囬鍓х厯婵犵數濮电喊宥夋偂韫囨稒鐓曢柕澶嬪灥閸犳碍瀵奸崘銊庢棃鎮╅棃娑楁勃濡炪値鍘煎ú顓㈢嵁閹达箑绀嬫い鏍ㄧ☉閳ь剛绮穱濠囶敍濞戞瑣浠ф繛瀵稿Х椤牓鍩為幋锔藉亹闁割煈鍋呭В鍕節濞堝灝鏋熼柟鍛婂▕瀵偊宕橀鍢壯囨煕閵夘垳鍒板ù婊呭亾閹便劌顫滈埀顒€螞鐠恒劏濮冲ù鐘差儐閻撴瑦顨ラ悙鑼虎闁诲繗灏欓埀顒冾潐濞叉牕鐣烽鍕叀濠㈣泛艌閺嬪酣鏌熺€涙绠撶紒鐘虫そ濮婂宕掑▎鎰偘濡炪値鍋勯ˇ顖炩€﹂崹顕呮建闁逞屽墮閻ｇ兘濡烽埡浣哄姦濡炪倖甯掗崐鑽ゅ婵傚憡鐓忓┑鐐茬仢閸旀挳鏌ｉ幘鐐藉仮闁哄矉绱曟禒锕傛偩鐏炴縿鍎查妵鍕槺缂佽埖宀稿璇测槈閵忕姷顔掗梺鍝勵槹閸ㄧ敻骞楅悽鍛娾拺閻犲洠鈧櫕娈梺鎼炲劘閸斿本绂嶈ぐ鎺撯拺闁兼祴鏂侀幏锟犳煕閹剧澹橀柍缁樻尰閵堬綁宕橀埡浣风敾婵犵數濮撮敃銈夊箠鎼淬劊鈧倹绺介崨濠備缓濡炪倖鐗楁笟妤€鈻撳鍛亾鐟欏嫭绀冮柛銊﹀娣囧﹤顫㈠畝濠冃紓浣哄亾閸庢娊濡堕幖浣哥畺婵°倕鎳忛弲鏌ュ箹缁厜鍋撳畷鍥跺晥缂傚倷鑳堕搹搴ㄥ储婵傚憡鍋夊┑鍌滎焾閽冪喖鏌ㄥ┑鍡╂Ц閸ユ挳姊洪崨濠佺繁闁哥姵鐗犲鎼佹偐濞村鏂€濡炪倖姊婚妴瀣叕椤掑倻纾介柛灞剧☉閸濆搫鈹戦敍鍕毈妤犵偛娲鍓佹崉椤垵鏁介梻鍌欒兌閹虫捇鎮洪妸褍鍨濈€光偓閸曨偄鍤戦梺鍓插亖閸庢煡鍩涢幒鎳ㄥ綊鏁愰崨顔兼殘闂佺灏欓…鍫ュ煘閹达富鏁婇柣鎰靛墯濮ｅ牓姊虹拠鈥虫殭闁搞儯鍔屾禍褰掓⒑閼测斁鎷￠柛鎾磋壘閳绘挻銈ｉ崘鈹炬嫼闂佺厧顫曢崐鏇㈠几閹存繍鐔嗛柣鐔煎亰閸庢梻鈧鍠撻崝宥囩矉閹烘柡鍋撻敐搴′簻闁逞屽墰閺佸寮婚妸銉㈡斀闁糕剝渚楅埀顒侇殔闇夋繝濠傛噹娴犻亶鏌＄仦鍓р槈閾伙絿绱撴担濮戭亪鍩€椤掍礁濮堥柟渚垮妽缁绘繈宕橀埞澶歌檸闁诲氦顫夊ú蹇涘礉瀹ュ洦宕叉繝闈涱儏绾惧吋鎱ㄥΟ鍝勬倯缂傚秴妫濆濠氬磼濞嗘埈妲梺纭咁嚋缁绘繂顕ｆ繝姘╅柍鍝勫€搁崜褰掓⒑缁嬭法鐏遍柛瀣洴瀵即濡烽埡鍌滃帗閻熸粍绮撳畷婊冾潩鐠轰綍锕傛煕閺囥劌鐏犵紒鐘冲▕閺岀喓鈧稒顭囨俊鍥煕鐎ｎ偅宕勯柕鍥ㄥ姍楠炴帡骞嬮悙鍓佸彂濠碉紕鍋戦崐鏍暜閹烘纾归柣銏㈩焾绾惧鏌熼幑鎰厫闁哥姴妫濋弻娑㈠即閵娿儱顫銈忚礋閸旀垵顫忓ú顏勭闁绘劖褰冮‖鍫濃攽閻愮偣鈧鎹㈠┑瀣畺濞村吋鎯岄弫濠勭棯閹峰矂鍝虹€点倖妞藉娲焻閻愯尪瀚板褜鍠楅妵鍕即椤忓棛袦濡炪們鍨洪〃濠傜暦閻旂⒈鏁冮悗锝冨妼婵倿鏌＄仦璇插鐎殿噮鍣ｅ畷鎺戭煥閸愵亶鍋х紓鍌氬€搁崐鍝ョ矓閹绢喗鍤愭い鏍仜閻撴﹢鏌熸潏楣冩闁稿鍔欓弻娑⑩€﹂幋婵呯凹濠殿噯绲界€氭澘顫忛搹鍦煓婵炲棙鍎抽崜杈╃磽娴ｅ壊鍎愰柛銊ャ偢閹鈧綆浜栭弨浠嬫煟閹邦剙绾фい銉у仱閺岀喖宕ㄦ繝鍐ㄥ攭闂佺硶鏂侀崑鎾愁渻閵堝棗绗掗柨鏇畵閹箖鎮界喊妯轰壕閻熸瑥瀚粈鈧梺缁樼墪閵堟悂濡存担鑲濇棃宕ㄩ鐘插Е婵＄偑鍊栫敮鎺楀磹婵犳碍鍎楅柛鈩冾殢閻斿棝鎮归崫鍕儓妞わ富鍓熼弻娑氣偓锝庡亝瀹曞矂鏌熼鎯у幋鐎殿喛娉涢埢搴ㄥ矗閵壯咃紴闂傚倸鍊烽懗鍫曗€﹂崼銉晞闁告稑鐡ㄩ弲婵嬫煏閸繍妲告潻婵嬫⒑閸︻厼鍔嬮柟绋垮⒔瀵囧焵椤掆偓閳规垿顢欓弬銈勭返闂佸憡锕㈢粻鏍х暦閵忋値鏁傞柛顐ゅ暱閹锋椽姊洪崨濠冨鞍鐟滄澘鍟粋宥呪攽閸垻锛滈柣鐘叉处瑜板啴鍩€椤掆偓濞尖€崇暦濞差亜鐒垫い鎺嶉檷娴滄粓鏌熼悜妯虹仴闁逞屽墮缂嶅﹤鐣烽悽绋跨劦妞ゆ帒瀚埛鎴︽倵閸︻厼顎岄柛銈嗙懅缁辨帗寰勭仦鎯ф畬闂佷紮绲块崗妯虹暦閿熺姵鍊烽柍鍝勫亞濞兼梹绻濋悽闈涗粶婵☆偅鐟╁畷褰掓偨閸濄儱绁﹀┑掳鍊曢幊蹇涘煕閹烘嚚褰掓晲閸パ冨闂佹悶鍊愰崑鎾绘⒒娴ｇ瓔鍤欑紒缁樺灩閹广垽宕熼姘卞姦濡炪倖甯婄粈渚€宕甸鍕厱闁绘ê鐤囨竟妯汇亜閺囶亞绉い锕€缍婇弻娑㈠煘閹傚濠碉紕鍋戦崐鏍暜閹烘柡鍋撳鐓庡籍鐎规洘鍔欏畷褰掝敃閵堝浂鍟庨梻浣稿閸嬪懐鎹㈤崟顒傤浄闁靛繈鍊栭悡娑㈡倵閿濆骸浜為柍顖涙礋閺屾洟宕惰椤忣厽銇勯姀鈽呰€块柟顔规櫊楠炴捇骞掗幋鐙€鍚呴梻浣筋嚙鐎涒晠顢欓弽顓為棷妞ゆ洍鍋撶€规洘鍨剁换婵嬪炊閳轰胶銈︽繝纰樻閸ㄧ敻宕戦幇顔碱棜闁稿繘妫跨换鍡樸亜閺嶃劎绠栭柕鍡楀暞閹便劎鎲撮崟鍨杹濠殿喖锕︾划顖炲箯閸涘瓨瀵犲璺侯槹閻繘姊绘担绋挎毐闁搞垺鐓￠幃褔骞樺畷鍥ㄦ濠电姴锕ら崯鐘诲几鎼淬劍鐓欓柟顖嗗拑绱為梺鍛婃缁犳垿鈥旈崘顔嘉ч柛鈩冾殘閻熴劑姊虹粙鍖″伐闁硅绱曠划瀣箳閹惧绉堕梺闈涱煭缁犳垵顕ｉ幐搴ｇ瘈闁汇垽娼у瓭闂佸摜鍣ラ崹鑸典繆闂堟稈鏀介柛銉缁犳艾顪冮妶鍡楀闁搞劌缍婂鍐测枎閹惧鍘撻梺鑺ッˇ钘壩ｇ憴鍕闁绘挸娴风粻璇测攽閳╁啯鍊愭鐐叉喘閸┾剝鎷呴幓鎺嶅濠电娀娼уΛ顓烆焽閺嶎厽鐓ｉ煫鍥ㄦ尰鐠愶繝鏌ｉ鐔烘噰闁哄瞼鍠撶划娆撳锤濡ゅň鍋撳Δ鍛厸闁逞屽墴椤㈡﹢鎮欓埡鍌涙澑闂備胶绮崝鏇烆嚕閸洖闂柣鎴烆焽缁犻箖鏌涘▎蹇ｆШ闁活厼鐭傞弻娑㈠箳閹惧磭顑傞梺閫炲苯澧剧紓宥呮瀹曚即寮介銈勭瑝闂佽鍎兼慨銈夋偂濞嗘挻鐓欐い鏍ф閸熸娊宕洪悙瀵哥閻庢稒顭囬惌瀣磼鐠囪尙澧曟い顐㈢箰鐓ゆい蹇撳缁愭稒绻濋悽闈浶㈤柛濠冩倐閿濈偤宕ㄧ€涙ǚ鎷洪梺鍛婄箓鐎氼剟鍩€椤掑嫷妫戞繛鍡愬灩椤繈宕滄担鍝ャ偊闂傚鍋勫ú锔剧矙閹烘绠氶柣鎰劋閻撴洟鏌ㄩ弮鍥跺殭妤犵偞锕㈤弻銊モ槈濞嗘垹鐣虹紓浣虹帛缁嬫帒顭囪箛娑樼鐟滃秹宕虹仦鍓х瘈闁靛繈鍨洪崵鈧梺鎸庢处娴滄粓鎮鹃悜钘夊嵆闁靛繒濮烽悿鈧俊鐐€栭幐鑽ゅ垝閸垼濮冲┑鐘崇閳锋垿鏌ｉ悢鐓庝喊闁搞倗鍠栭弻娑氣偓锝庡墮閺嬫稒顨ラ悙璇ц含鐎规洖鐖奸崺鐐哄箚瑜屾竟鏇㈡煟閻斿摜鎳冮悗姘煎幘缁牓宕橀埡鍐啎闂佸憡鐟ラˇ杈ㄦ櫠閻㈠憡鐓欐い鏃囨閸斻倝鏌嶇憴鍕仼闁逞屽墾缂嶅棙绂嶉悙鏍稿洭寮跺▎鐐瘜闂侀潧鐗嗗Λ妤冪箔閹烘鐓曞┑鐘插暞閸婃劙鏌ｅ☉鍗炴珝妤犵偛娲幃褔宕煎顓烆伜婵犵數鍋犻幓顏嗗緤娴犲绠熼柨鐔哄Т閻ゎ噣鏌ｉ幇顒傛勾闁逞屽墯鐢帡锝炲┑瀣垫晣鐟滃酣鎮挎笟鈧幃妤冩喆閸曨剛顦ㄥ┑鐘灪閿曘垽鏁愰悙娴嬫斀閻庯綆鍋勫▓婵嬫⒒閸屾氨澧涚紒瀣灦缁旂喖骞掑Δ浣哄幗闁硅偐琛ラ埀顒€鍟挎潏鍛存⒑缁嬫鍎愰柟鐟版喘瀵鈽夐姀鐘插祮闂侀潧顭堥崕閬嶏綖椤愶附鈷戦柛娑橆煭閼版寧绻涙担鍐叉娴滄瑩姊绘担铏瑰笡闁挎洏鍨归…鍥槼缂佸倹甯掗…銊╁醇閻斿搫骞楅梻濠庡亜濞诧箑顫忛懡銈囦笉闁绘劗鍎ら悡娆愩亜閺冣偓閺嬪鎳撻崸妤佺厱闁冲搫顑囩弧鈧悗瑙勬磸閸旀垿銆佸▎鎾崇畾鐟滃秶绮鑸碘拻闁稿本鐟︾粊鏉库攽椤斿搫鈧繈寮€ｎ亶娓婚柕鍫濈箳閻ｈ櫕淇婇銏狀伂闁诲繑甯″娲焻閻愯尪瀚板褜鍨崇槐鎺旂磼濡偐鐣甸梺宕囩帛閹瑰洤鐣疯ぐ鎺濇晩闁伙絽濂旂花顕€姊婚崒娆掑厡妞ゎ厼鐗撻、鏍幢濞戞顔夐梺鎼炲劀鐏炲墽绋侀梻浣瑰劤缁绘劕锕㈡潏鈺侇棜闁稿繐鍚嬮崣蹇斾繆閵堝倸浜惧┑鈽嗗亝閻╊垰鐣峰┑瀣濞达絽婀遍崢浠嬫椤愩垺澶勯柟姝屽吹缁鈧綆鈧垻鎳撻…銊︽償濠靛浠愰柣搴ゎ潐濞叉ê顪冩禒瀣槬闁逞屽墯閵囧嫰骞掑澶嬵€栨繛瀛樼矋缁捇寮婚悢鐓庝紶闁告洦鍓﹀Λ鐐寸箾鐎涙鐭掔紒鐘崇墪椤繘鎼圭憴鍕彴闂佽偐鈷堥崜娑㈩敊婢跺瞼纾藉ù锝囩摂閸ゆ瑩鏌ｅΔ浣瑰碍闁伙絽鍢茬叅妞ゅ繐鎳庨埀顒傚厴閺屾稑鈹戦崱妤婁紑濡炪倖鎸诲钘夘潖濞差亜绠伴幖娣灮閿涙洟姊虹粙娆惧剱闁圭懓娲濠氭晲婢跺﹦顔撻梺鍛婃处閸橀箖鎯侀崼銉︹拺闁告繂瀚﹢浼存煟閳哄﹤鐏︾€规洘妞藉畷鐔碱敍濮橀硸妲伴梻浣虹帛閸旓箓宕滃☉銏犳辈妞ゆ挾鍋愰弨浠嬫煟閹邦剚鈻曢柛銈囧枎閳规垿顢氶埀顒€顭囪閳ワ箓宕惰閺嬪酣鏌熼幆褏锛嶉柛妯绘尦濮婅櫣娑甸崨顔兼锭闂傚倸瀚€氭澘鐣烽幇鐗堝€婚柤鎭掑劤閸樺崬鈹戦悙鍙夘棞婵炲瓨鑹惧嵄闁归棿鐒﹂悡鐔哥節闂堟稒澶勯柍閿嬪笧缁辨帗娼忛妸锕€闉嶉梺鐟板槻閹虫﹢骞冮悜钘夌妞ゆ柧鍕橀崑鈩冪節閻㈤潧袥闁瑰嘲鍟村畷銊╊敊閻ｅ苯娑ч梻鍌欑閹诧紕鏁Δ鍐╂殰闁绘劕鎼悞鍨亜閹烘埊鍔熺紒澶屾暬閺屾盯鎮╁畷鍥р拡缂備緡鍠栭…鐑界嵁鎼淬劍鍤嶉柕澹啫绠伴梻鍌欒兌椤牓寮甸鍌氭瀳鐎广儱顦粻姘舵煕椤愶絿璐╅柣鐔煎亰閻撱儵鏌涘☉鍗炲箳濠㈣娲滅槐鎾存媴閾忕懓绗￠梺鐑╂櫓閸ㄥ爼鎮伴閿亾閿濆骸鏋熼柛濠勫厴閺屾盯鈥﹂幋婵呯盎濠电偛鎲為崶銊㈡嫽婵炶揪缍€濞咃絿鏁☉銏″仺妞ゆ牗绮屾禒杈┾偓娈垮枟閻擄繝銆侀弴銏犖ч柛鈾€鏅滅紞妤呮⒒娴ｅ憡璐￠柛搴涘€濋妴鍐幢濞戞锛涢梺瑙勫婢ф鎮￠悩娴嬫斀妞ゆ棁妫勬慨鍥煃瑜滈崜姘躲€冩繝鍌ゅ殨闁瑰墎鐡旈弫鍐煥閺冨泦鎺楀箯濞差亝鐓熼柣妯哄级缁€宀勬煃瑜滈崜婵嗏枍閺囥垺鍊剁€广儱鎷嬪〒濠氭煏閸繂鏆欏┑鈥炽偢閺屻劑寮撮妸銈夊仐闂佺粯渚楅崳锝呯暦濮椻偓椤㈡瑩鎸婃径灞绢€嶆繝鐢靛О閸ㄧ厧鈻斿☉妯滄稑鈻庨幘鏉戔偓璺恒€掑锝呬壕闂佸搫鐭夌紞渚€骞冮埡鍛闁告稒婢橀悞濠氭⒒娴ｅ憡鍟為柡灞诲姂瀵敻顢楅崟顐ょ杽闂侀潧艌閺呮稓绮堥崒鐐粹拻闁稿本鍑归崵鐔虹磼閻樺啿鍝烘慨濠呮缁辨帒螣閸濆嫅鏇熺箾鐎涙鐭嬬紒顔芥崌瀹曟椽鍩€椤掍降浜滈柟鍝勭Ф閸斿秶绱掗埀顒勫礃閳瑰じ绨婚梺闈涱煭缁蹭粙宕濋敂绛嬫闁绘劕顕晶顒勬煙瀹勭増鍤囬柟顔惧厴瀵爼宕归鍛棞闂傚倸鍊搁崐鐑芥嚄閸洍鈧箓宕奸妷锕€鍓舵繝闈涘€婚…鍫㈠缂佹绠鹃柟瀛樼懃閻忣亪鎮楀顒佸殗闁哄矉缍佸顒勫箰鎼淬垹鏋戠紓鍌欒兌婵炩偓缂佺姵鐗犲濠氭偄鐞涒€充壕婵炴垶鐟悞浠嬫煙閸愭彃鏆ｉ柡宀嬬秬缁犳稒绻濋崘鈺冨綃婵°倗濮烽崑娑樜涘┑瀣畺闁靛繈鍊曠粈鍌炴倶韫囨梻澧悗姘偢濮婄粯鎷呴崨濠呯濡炪値鍘奸悧蹇涘焵椤掍胶鈻撻柡鍛箖缁旂喖寮撮姀鈥充缓闂佸憡绋戦敃锕傚储闁秵鐓熼幖鎼灣缁夌敻鏌涚€ｎ亝鍣藉ù婊冩啞鐎佃偐鈧稒顭囬崢顏堟⒑閹肩偛鍔€闁告劕褰為惀顏堟⒒娴ｇ瓔鍤冮柛銊ュ船铻為柛鎰ㄦ櫆閸欏繘鏌嶈閸撶喖寮婚弴锛勭杸閻庯綆浜炴导鍕⒑閸涘鎴犲垝閹炬剚娼栫紓浣股戞刊鎾煕濞戞﹫鏀婚柛搴㈡崌濮婂搫煤鐠囨彃绠瑰銈忕畳娴滎剙危閹扮増鍊烽柛婵嗗閸旓箑顪冮妶鍡楃瑨闁稿﹨宕垫竟鏇熺附閸涘﹦鍘藉┑鈽嗗灥濞咃綁鏁嶅鍡欑闁圭粯甯為幗鐘炽亜閵婏絽鍔﹂柟顔界懄濞煎繘骞戦幇銊ヤ壕闁秆勵殕閻撴瑩鏌ｉ幘铏崳缂佸鍎ら妵鍕閳╁啰顦伴梺杞扮劍閸旀牠骞嗛弮鍫濈労闁告劏鏅濊ぐ锝呪攽閻樺灚鏆╁┑顔惧厴瀵偊宕ㄦ繝鍐ㄥ伎闂佹眹鍨规竟濠囧极婵犲洦鐓涚€广儱楠搁獮鏍磼閹邦収娈滈柡灞糕偓鎰佸悑閹肩补鈧磭顔戦梻浣告惈閹冲繒鎹㈤崼銉ヨ摕闁哄洨鍠撶粻楣冩煕椤垵鏋涘┑顔碱樀濮婃椽宕崟闈涘壈缂備礁顦紞濠傤嚕婵犳艾惟闁靛鍨洪弬鈧梻浣虹《閸撴繆鎽梺璇″枟閻熲晛顫忓ú顏勭闁绘劖褰冮‖澶岀磽娴ｇ瓔鍤欓柛鐔跺嵆楠炴垿濮€閻橆偅顫嶉梺闈涚箳婵挳鎳撻崹顔规斀闁宠棄妫楅悘銉︺亜閺囧棗鎳庨弸鍫⑩偓骞垮劚濞层劎澹曢挊澹濆綊鏁愰崨顔藉創閻忓繐绻樺娲川婵犲孩鐣锋繝鐢靛仜閿曨亪骞冩导鎼晪闁逞屽墮椤曪絾绂掔€Ｑ€鍋撻弽顓炍ㄩ柕澶嗘櫅瀵澘顪冮妶鍐ㄧ仾妞ゃ劌锕畷娲焵椤掍降浜滈柟鐑樺灥椤忣亪鏌涙繝鍛厫闁靛洤瀚粻娑㈠箻鐠轰警鏉搁梻浣侯焾閿曘倝鎮樺璺虹疄闁靛鍎哄銊╂煕閳╁喚娈旂紒鐘茬秺濮婂搫鐣烽崶鈺佺濠电偛寮堕敃銏ょ嵁閸儱惟闁挎柨澧介惁鍫ユ⒑閸涘﹥澶勯柛妯垮亹缁參鏁撻悩鏂ユ嫼闂佽崵鍠愬妯何ｆ繝姘厵闁惧浚鍋撻懓鍧楁煟濞戝崬娅嶇€殿喕绮欓、姗€鎮㈢亸浣镐壕闁绘垼濮らˉ濠冦亜閹伴潧浜滄鐐寸墵閺屾盯濡搁敂鍓х暤闂佸疇顫夐崹鍧楀极瀹ュ绀嬫い鎰ㄥ墲濠⑩偓闂傚倷鑳堕…鍫ｅ櫣闂佸憡渚楅崹鎶剿囬鐐粹拺闁硅偐鍋涢崝姗€鏌涢弬娆惧剳闁瑰箍鍨藉畷鍗炩槈濞嗘垵骞堥梻渚€娼чˇ浠嬪窗閺嶃劍娅犳い鏂垮⒔绾惧ジ鏌嶈閸撶喎鐣烽崡鐐╂婵炲棙鍨甸獮宥夋⒒娴ｈ櫣甯涢柛銊ョ埣閺佸姊虹拠鑼缂佸缍婂濠氭晬閸曘劌浜鹃柨婵嗙凹闁垶鏌涘▎蹇擃伃闁哄备鈧磭鏆嗛柍褜鍓熷畷浼村冀椤撶偟鐣哄┑鐐叉閹尖晠寮崱娑欑厓鐟滄粓宕滈悢鐓幬ラ柛宀€鍋涚粻顕€鏌ら幁鎺戝姢闁告﹢浜堕弻锝嗘償椤栨粎校闂佺顑呴幊鎰閹间礁绠ユい鏂垮⒔閿涙粌鈹戞幊閸婃洟宕锕€鍑犳繛鎴欏灪閻撴洟鏌嶇憴鍕姢濞存粎鍋撴穱濠囨倷椤忓嫧鍋撻弽褜鍟呭┑鐘宠壘绾惧鏌熼悙顒傛殬濞存粍绮撻弻锟犲炊閺堢數鏁栫紓浣割樈閸犳濡甸崟顖氼潊闁炽儱鍟块幗鐢告⒑缁洘鏉归柛瀣尭椤啴濡堕崱妤€娼戦梺绋款儐閹瑰洭寮婚敐澶嬫櫜闁搞儜鍐ㄧ闂備浇顕栭崰鎺楀礈濠靛绠氶柡鍌濐嚦閻旇櫣纾兼俊顖滅帛缁额偊姊婚崒姘偓鐑芥嚄閸撲焦鍏滈柛顐ｆ礀缁€鍫熺節闂堟侗鍎忛柡鍕╁劦閺屾盯骞囬棃娑欑亪缂佺偓鍎抽…鐑藉蓟閻旂厧绠查柟浼存涧濞堫參姊绘担鏂ら獜闁稿﹥鐗楃粚杈ㄧ節閸ヮ灛褔鏌涢弴銊ュ绩缂佹劖顨呴埞鎴﹀煡閸℃ぞ绨婚梺鐟板暱闁帮綁鍨鹃弮鍫濈妞ゆ柨妲堣閺屾盯鍩勯崘鐐暥濡炪値鍋勫ú顓烆潖濞差亜绠归柣鎰絻椤姊虹粙璺ㄦ槀闁稿﹥娲熼、姘跺Ψ閳轰胶顦板銈嗙墬濮樸劑藝閺夋娓婚柕鍫濇婢ь剛绱掔€ｎ偅宕岀€规洏鍨介幃浠嬪川婵炵偓瀚奸柣鐔哥矌婢ф鏁Δ鍛櫖闁绘柨鍚嬮悡鐔兼煙閾忕懓浠ч柣锝囨暩閳ь剚顔栭崳顕€宕戦崨顓х劷闊洦绋戦悡娑㈡煕閹板吀鎮嶇紒杈ㄧ叀濮婄粯鎷呴崨濠冨創闂佸摜鍣ラ崑濠傜暦閹版澘绠瑰ù锝囶焾閸ゆ垵鈹戦悙鏉戠仸闁糕晛鍟村畷鎴﹀箻閺傘儲鐏侀梺鍓茬厛閸犳鎮樺澶嬧拺閻熸瑥瀚幗鍐╃箾閸涱喗绀嬫鐐茬墦婵℃悂鍩℃担鍝勫Е婵＄偑鍊栫敮鎺斺偓姘煎弮閹繝濡烽敂鍓ь啎闂佺懓顕导婵嬵敂閸偅鏅滈梺鍐叉惈閸嬪棗鈻撴禒瀣厽闁归偊鍘介崕妤佺箾閸喓鐭嬮柟渚垮妽缁绘繈宕熼鐐殿偧闂備胶鎳撻崲鏌ュ箠濮椻偓楠炴牞銇愰幒鎾充画闂佽顔栭崳顕€宕戣濮婂宕掑▎鎴М闂佸湱鈷堥崑鍡涘箖椤曗偓椤㈡洟鏁冮埀顒傜矆婢舵劖鐓欓弶鍫熷劤椤╊剛鈧鎸烽悞锔界┍婵犲洤围闁稿本鐭竟鏇熶繆閻愵亜鈧倝宕㈣ぐ鎺戠闁瑰瓨绻勯弳锕傛煟閹惧磭宀搁柡鈧禒瀣厱妞ゆ劗濮撮悘顏堟煟鎼搭喖娅嶆慨濠傤煼瀹曟帒鈻庨幋顓熜滈梻浣侯攰椤曟粎鎹㈠┑鍡欐殾婵犻潧顑嗛弲婵嬫煕鐏炵偓鐨戦柣娑栧劚閳规垶骞婇柛濠冩礋楠炲﹥鎯旈敐鍜佹閻熸粎澧楃敮妤呮偂閺囩喆浜滄い鎾跺枎閻忋儱霉濠婂嫮绠為柡灞剧☉閳诲氦绠涢弴鐙€鍞瑰┑鐑囩到濞层倝鏁冮鍫涒偓浣糕槈濮楀棛鍙嗛梺鍛婂姂閸斿鍒掗鐐粹拺婵懓娲ら悞娲煕閵娾晜娑ч柍缁樻煥閳藉鍩楅埞鎯т壕闁挎洖鍊归崵鍕亜閺嶇數绋诲鍥⒒閸屾瑨鍏岄柟铏崌楠炲鍩勯崘顏嗩啎婵犵數濮撮崑鍡涘吹閺囥垺鍋ｉ柛銉ｅ妿閵堝瓨淇婇幓鎺斿ⅵ闁哄本娲濈粻娑㈠即閻愭劑鍎甸弻娑樜熺紒妯哄攭濠殿喖锕ュ钘夌暦濠婂牊鍤戞い鎺嗗亾閻㈩垬鍎靛娲传閵夈儛锝囩棯閺夎法肖闁逞屽墴濞佳囧Χ缁嬭法鏆﹀┑鍌滎焾鍞梺鎸庢磵閸嬫捇鏌嶈閸撴瑩鎮樺杈ㄥ床婵炴垯鍨归柋鍥ㄧ節闂堟稓澧旈柧蹇撻叄濮婃椽宕崟闈涘壋闂佸摜濮甸悧鐘差嚕婵犳碍鍋勫┑鍌氼槹濡椼劑鏌ｈ箛鏇炰粶濠⒀冣偓鐔翠汗鐟滄柨顫忓ú顏呯劵婵炴垶鍩冮弫鈧梻浣告啞濮婂綊宕归崹顔炬殾婵炲樊浜滈悞鍨亜閹哄秹妾峰ù婊勭矒閺岀喖鎮滃Ο铏逛淮濡炪倕娴氭禍顏堝蓟閿濆绠婚柛妤冨仜婵洜绱撴担铏瑰笡闁烩晩鍨堕悰顔锯偓锝庡枟閸婅埖绻涢懠棰濆敽闂侇収鍨遍妵鍕閳╁喚妫冮梺绯曟櫔缁绘繂鐣烽幒妤€围闁糕檧鏅涢弲顒勬⒒閸屾瑨鍏岀紒顕呭灦瀹曟繈寮介鐐电暰闁诲繒鍋犺闁哄妫冮弻锟犲炊閳轰絿銉х棯閹规劕浜圭紒杈ㄦ尰閹峰懐鎷犻敍鍕Ш缂傚倷鑳舵慨鐑藉磻閵堝钃熼柣鏃傗拡閺佸﹪鏌ゆ慨鎰偓妤呮偂閹炬枼鏀介柍钘夋娴滄粓鏌涢悤浣镐喊闁糕斂鍎插鍕箾閵忊剝鈷愰柟宄版噽缁瑥鈻庨柨顖氫壕闊洦绋掗埛鎺楁煕鐏炴崘澹橀柍褜鍓涢崗姗€骞冮悙鐑樻櫇闁稿本姘ㄩ悾娲⒑閸撴彃浜濇繛鍙夌墱缁牊寰勯幇顓犲幍闁诲孩绋掗…鍥╃不閵夆晜鐓熼柟鐑樻⒐濞呮洟鏌熼崣澶嬪€愮€殿噮鍣ｅ畷鐓庘攽閸垺姣囨繝寰锋澘鈧呭緤娴犲鐤い鏍仜绾惧綊鏌ゆ慨鎰偓妤冨閸忚偐绠鹃柟瀵稿剳娓氭盯鏌涙惔銏犲闁哄矉绻濆畷銊╊敃閵忣澀绱欐繝娈垮枛閿曘儱顪冮挊澶屾殾闁靛濡囩弧鈧梺鍛婂姦閻撳牆危闁秵鈷掑ù锝勮閻掔偓銇勯幋婵囧櫧闁逞屽墯绾板秴顭垮鈧幃楣冩倻閼恒儱浠虹紓浣割儓濞夋洟顢樺ú顏呪拺闁圭瀛╅ˉ鍡欐偖濞嗘挻鐓欓梺鍨儐閵囨繃鎱ㄦ繝鍌ょ吋鐎规洘甯掗～婵嬪础閻戝棙婢戠紓鍌氬€风粈渚€顢栭崱娑樼濠电姵鑹鹃悿楣冩煕椤愶絾绀€闁告濞婇弻锝夊籍閸屾粎鐦堢紓浣靛妼椤嘲顫忓ú顏勭閹兼番鍨婚崣鍡涙⒑鐠囪尙绠茬紒璇插€块幃楣冩偨缁嬪灝鑰垮┑鐐村灦閻熝囧储闂堟侗娓婚柕鍫濇閻撱儵鏌涘Ο鑽ょ煉鐎规洘鍨块獮妯兼嫚閸欏妫熼梻渚€娼ч¨鈧┑鈥虫喘閸┾偓妞ゆ巻鍋撴い顓炲槻椤繘鎼圭憴鍕瀭闂佸憡娲﹂崑鍕叏閵忕媭娓婚柕鍫濇婢跺嫰鏌涘▎蹇撴殭闁伙絿鍏樻慨鈧柨娑樺濞村嫰鏌ｆ惔顖滅У闁稿鍋撻梺鍦焿濞咃絿妲愰幘璇茬＜婵炲棙鍨垫俊浠嬫煢閸愵喕鎲鹃柡宀嬬秮楠炴﹢宕￠悙鎻捫曢梻浣告惈閻ジ宕伴幘璇茬闁绘ü璀﹀Σ鍓х磼閸撗冧壕閻庣瑳鍛床婵炴垯鍨归獮銏ゆ煙闁箑澧板ù鐓庣墦閹鎲撮崟顒傗敍缂備礁寮堕崕鎶筋敋閵夆晛绀嬫い鏍ㄥ哺閸炶泛鈹戦悩璇у伐闁硅櫕鍔曢埢鏃堝锤濡や讲鎷婚梺绋挎湰閸戝綊鎮￠鍕厱閻庯綆浜滈鈺呮婢舵劖鐓曢柡鍥ュ妼楠炴牜绱掗煬鎻掆偓婵嬪蓟閿曗偓铻ｅ〒姘煎灡閳绘捇姊洪幖鐐测偓鏍哄鈧俊鐢稿礋椤栨艾宓嗗┑掳鍊愰崑鎾趁瑰鍫㈢暫婵﹥妞藉畷顐﹀礋椤愵偅校闂備線鈧偛鑻晶顔剧棯缂併垹寮€殿喗濞婂畷鍗炩槈濞嗘垵甯楅柣鐔哥矋缁挸鐣峰鍫熷亜濡炲瀛╁▓鐐箾閺夋垵鎮戞繛鍏肩懇瀹曟﹢鍩€椤掆偓椤啴濡堕崱妯烘殫闂佺顑囬崰鏍箖閹灐娲敂閸涱亝瀚奸梻浣告惈閸婂爼宕曢幓鎺嗘瀺闁告稑鐡ㄩ悡鏇㈡煟閺囨氨顦﹂柣蹇ュ閳ь剝顫夊ú妯好洪悢鐓庣畺闁靛繈鍊曠粈鍌炴煠濞村娅呴悽顖炵畺濮婄粯绻濇惔鈥茬盎濠电偛鐪伴崹钘夌暦閺囥垹绠柦妯侯槺閻ｆ椽姊虹粙璺ㄧ妞ゆ垶娲樼粋宥咁煥閸喓鍘棅顐㈡处濞叉牗鐗庨梻浣规偠閸婃洖煤閿曞倸绠為柕濠忓缁♀偓闂佸憡娲﹂崢鑲╃箔閿熺姵鈷戦柣鐔告緲濡插鏌熼搹顐€挎鐐插暙椤劑宕楅崜褍鏋涢柟顔界矊铻ｉ柛蹇撳悑椤斿懘姊婚崒娆愮グ妞ゆ泦鍛亾濞戞帗娅婃い銏＄懇瀵粙顢橀悙鐢靛炊闂備礁鎼粙渚€宕㈡禒瀣；濠㈣泛艌閺€浠嬫煕鐏炲墽顣查柟鎻掓憸閳ь剝顫夐幐椋庢濮樿泛钃熼柣鏂垮悑閸嬪鏌涢銈呮灁闁告埊绱曠槐鎾存媴閹绘帊澹曢梻浣告啞閸旓箓宕板Δ鍛亗闁绘鏁稿Λ顖炴煛婢跺﹦浠㈤柤鍝ユ嚀椤儻顧侀柛銊ㄤ含閹广垹鈽夐姀鐘诲敹闂侀潧锛忛崨顔界槖濠电姵顔栭崰鏍晝閵娿儮鏋嶉柨婵嗘处椤洟鏌熼悜妯烘闁绘柨鍚嬮崐濠氭煃閸濆嫬鈧悂顢斿ú顏呪拻闁稿本鐟чˇ锕傛煕閻旈攱鍋ョ€规洘鐓″濠氬Ψ閿曗偓娴滈亶姊洪崷顓炰壕闁告挻宀稿畷鐢稿即閻旂繝绨婚梺瑙勬緲婢у酣鎮鹃柆宥嗙厽闁归偊鍓ㄩ弨濠氭煏閸パ冾伃妤犵偞甯掗濂稿醇濠靛棗鑵愰梻鍌欑閹诧紕婀佺紓渚囧枟閻熴儵锝炶箛娑欐優閻熸瑥瀚弸鍌炴⒑閸涘﹥澶勯柛瀣笒铻為柛鈩冾焽缁♀偓闂佸啿鐨濋崑鎾绘煕閺囩偟浠涢柣锝呯埣濮婅櫣鈧湱濮甸ˉ澶嬨亜閿旇棄鈻曢挊婵嬫倵闂堟稒鎲哥痪鎯с偢瀵爼宕煎☉妯侯瀴闁诲繐娴氶崢浠嬪Φ閸曨垰绠婚柣鎰娴狀噣鎮楃憴鍕８闁告梹鍨块妴浣割潩鐠哄搫绐涘銈嗘礀濡稓澹曢懖鈺冪＝闁稿本鑹鹃埀顒佹倐瀹曟劙鎮滈懞銉ユ畱闂佸憡鎸风粈渚€宕瑰┑鍥ヤ簻闁哄秲鍔庨惌瀣偓瑙勬礃閻擄繝寮诲☉銏╂晝闁绘ɑ褰冩慨搴ｇ磽娴ｅ搫校闁绘娲熷﹢渚€姊虹紒妯忣亜螣婵犲洤纾块柟閭﹀幑娴滄粓鏌曟径鍫濆姢濠⒀勭〒缁辨帞绱掑Ο绗衡偓鎺戭熆鐟欏嫭绀堥柍褜鍓ㄧ紞鍡涘礈濞嗘挻鍋嬫慨妯垮煐閳锋垹绱掔€ｎ偄顕滈柟鐧哥秮閺屸剝鎷呯粵瀣濡炪倖娲╃徊鍓ф崲濠靛棭娼╂い鎺戝€告慨鍫曟⒒娴ｅ憡鍟為柛鏂跨箻瀵彃鈽夐姀鈺傛櫅闂佺懓澧界划顖炴偂閻斿吋鐓熼柡鍌涘閹叉悂鏌熼崘鎻掓殻闁诡喗顨呴～婵嬫偂鎼粹檧鎷梻浣虹《閺備線宕戦幘鎰佹富闁靛牆妫楃粭鍌滅磼閳ь剚鎷呯憴鍕伎婵犮垼鍩栭崝鏍偂閸愵亝鍠愭繝濠傜墕缁€鍫熺節闂堟侗鍎滅紓宥嗙墪椤法鎹勭悰鈥愁潓闂佸憡绻傜€氬嘲顭囬妸鈺傜厓鐟滄粓宕滃▎鎾村仼闁汇値鍨禍褰掓煙閻戞ê鐏撮柡浣圭矊閳规垶骞婇柛濠冨姍瀹曟垿骞橀崜浣猴紲闂佺粯锚绾绢厽鏅堕鍌滅＜缂備焦顭囧ú瀵糕偓瑙勬礀瀹曨剝鐏掗柣鐘叉穿鐏忔瑩銆傞幓鎺嗘斀闁绘劖顔栧Λ搴ㄦ煕鐎ｎ偄濮堢紒缁樼洴閸┾偓妞ゆ帒瀚悡娑㈡倶閻愭彃鈷旀繛鎻掝嚟閳ь剚顔栭崰妤呭箰閾忣偂绻嗛柟闂寸鍞梺闈涚墕濞诧箓寮叉總鍛娾拻闁稿本鐟х粣鏃堟煃瑜滈崜娑㈠磻濞戙垺鍤愭い鏍ㄧ⊕濞呯姴鈹戦悩宕囶暡闁绘挻娲樼换娑㈠幢濡ゅ啰顔囬梺鍝勬閻燂箓濡甸崟顖ｆ晝闁靛繈鍨婚鍥煟閹惧崬鈧牠濡甸崟顔剧杸闁圭偓鍓氭导鈧俊鐐€х€靛矂宕ｉ崘顭戞綎婵炲樊浜滈幑鑸点亜閹捐泛孝缂佹绻濋弻锝夊閳轰胶浠╅梺鎸庢穿缁犳捇骞婇悙鐑樼劶鐎广儱妫楁禍妤呮煙閻撳海鎽犻拑閬嶆煛閸屾浜鹃梻鍌氬€烽懗鍓佸垝椤栫偛绀夐柡宥庡厵娴滃綊鏌涢幇鍏哥敖婵☆偒鍨抽幉鎼佸籍閸繆鎽曢梺鎸庣箓閹叉﹢寮埀顒勫箯閸涘瓨鎯為柛锔诲幖鐢捇姊婚崒娆戭槮闁硅绱曢弫顔嘉旈崘鈺傛闂佺偨鍎查崜姘跺吹閺囥垺鐓欑€瑰嫭澹嗛悘閬嶆煟閵堝倸浜鹃梻浣筋嚙閸戠晫寰婂ú顏勭柧婵犲﹤鐗婇崕鎾荤叓閸ャ劎鈯曢柍閿嬪笒闇夐柨婵嗘噺閸熺偤鎮归幇鍓佺瘈闁哄本绋掗幆鏂库槈濡嘲浜炬繝闈涱儑瀹撲線鏌熼柇锕€骞戦柛瀣嚇閺屾盯骞囬埡浣割瀳闂佺顑呯粔鐟邦潖濞差亝鍋￠柡澶婄氨閹稿啰绱撴笟鍥ф珮闁搞劌鐖煎畷鍝勨槈閵忕姷顓洪梺鎸庢⒒閺咁偊宕㈤崡鐐╂斀闁绘劖娼欓悘锕傛煥閺囥劌浜扮€规洘绻堥幃銏ゆ惞閸︻叏绱查梻浣虹帛椤牆鈻嶉弴鐐垫殾鐎光偓閸曨剛鍘靛銈嗘⒒閻℃柨鈻撻弮鈧妵鍕敃閿濆洨鐤勯梺璇″枓閸撴繈骞嗛弮鍫熸櫖闁告洦鍘界紞渚€姊绘担绛嬪殭婵﹫绠撻敐鐐村緞婵炴帗妞藉浠嬵敇閻旇渹鐥梻浣规偠閸庢椽宕滃▎鎰垫敯闂傚倷绀佸﹢杈ㄦ櫠濡も偓椤灝螣閼测晙绗夐梺瑙勫劶婵倝鎮″▎鎾寸厵閻熸瑥瀚慨鍫㈢棯椤撶姴浜炬い銊ｅ劦閹瑩鎳犻鈧埅闈涒攽椤旂》榫氭繛鍜冪秮楠炲繘鎮╃紒妯烘濡炪倖甯掗崑鍡涘船濞差亝鈷掑ù锝勮閻掔偓銇勯幋婵囧缂佺粯鐩崺鈧い鎺嶉檷娴滄粓鏌曡箛濞惧亾闊厼顒㈡俊鐐€х粻鎴﹀疮閼愁垰绲归梻浣规偠閸庢粌顓奸崱妯绘瘞缂傚倸鍊峰ù鍥ь浖閵娧冨灊婵炲棗绻掗弳锕傛煏婵犲繐顩紒鈾€鍋撻梻浣告啞濞诧箓宕戦崟顓犵當婵鍩栭埛鎺懨归敐鍫燁棄闁告艾缍婇弻娑㈡偐閸愭彃顫掗梺璇″枤閸忔ɑ淇婇悿顖ｆХ闂佺顑嗛幐鎼侊綖濠靛鍋傞幖绮规閹奉偊姊绘担绛嬪殐闁哥姵顨婇垾锕傚炊椤掆偓閻掑灚銇勯幒鎴濃偓褰掑汲閳哄啰妫い鎾跺仧閸╋絿鈧娲橀崹鍧楃嵁濮椻偓閹虫粓妫冨☉娆戔偓顓㈡⒒娴ｅ憡鍟炴繛璇х畵瀹曟粌鈽夐埗鍝勬喘婵℃悂鍩￠崒婊冨箺闂備線娼х换鍡涘疾濞戙垺鍊堕柨鐔哄У閸嬨劍銇勯弽銉モ偓妤冨姬閳ь剟姊烘潪鎵妽闁告梹鐟╅獮鍐ㄢ枎瀵版繂婀遍埀顒婄秵閸嬪懘寮堕幖浣光拺閻犲洦褰冮崵杈╃磼闊厾鐭欓柟顔矫～婵堟崉閾忚鐓ｉ梻渚€娼ф蹇曟閺囩姴濮柍褜鍓熷娲濞戙垻宕紓浣瑰絻婢ц棄鈽夐悽鍛婂€锋い鎴濆綖缁ㄥ姊洪悷閭﹀殶闁稿绋掗幈銊╁炊椤掍焦鍤夐梺缁樺姌濞咃綁宕ｉ幘缁樼厱闁靛绲芥俊鍧楁煃椤栨稒绀嬮柡灞界Ч閺屻劎鈧綆浜濈拠鐐烘⒑閸濆嫭婀扮紒瀣尰缁傛帡鏁冮崒姘鳖槶閻熸粌閰ｅ畷鎶筋敇閻樼數锛濇繛杈剧悼閺屽宕楃仦绛嬬唵鐟滃酣銆冮崱娆戠煔閺夊牄鍔庣弧鈧梺绋胯閸婃牜鈧潧鐭傚铏圭磼濡纰嶆俊銈囧У閹倿鍨鹃弽顐熷亾閿濆骸澧扮痪鎹愭閵嗘帒顫濋浣规倷闂佸搫顑嗛惄顖炲蓟閿濆憘鏃堝焵椤掑嫭鏅濋柨鏃€鍎抽崹婵囥亜閹惧崬鐏柛瀣閺岋綁骞橀搹顐ｅ闯闂佸憡妫戠粻鎴︹€旈崘顔嘉ч柛鈩冾殘閻熴劑鏌ｆ惔銏犳惛闁告梹鍨垮畷娲焵椤掍降浜滈柟杈剧稻绾墎绱掗幇顓熲拻闁逞屽墯椤旀牠宕伴弴鐘插灊婵炲棙鎸堕埀顑跨椤粓鍩€椤掑嫬绠栨繛鍡樻尰閸ゆ垿鏌涢妸锔锯槈濞存粓绠栭弻娑⑩€﹂幋婵囩亐闂佽　鍋撳ù鐘差儐閻撶喖鏌熼柇锕€骞楃紓宥嗗灴閺岋綀绠涢妷鈺傤€嶉梺闈涙搐鐎氫即銆佸鈧幃娆徝圭€ｎ亙澹曢梺绉嗗嫷娈旈柡瀣╃窔閺屾盯骞囬棃娑欑亪缂佺偓鍎抽崥瀣崲濞戙垹绠ｉ柣鎰硾椤ユ繂螖閻橀潧浠滈柣妤佹尭椤繒绱掑Ο璇差€撻梺鍛婄☉閿曘儵宕曢幘鏂ユ斀闁绘劘灏欏﹢鎾煕閵娿劍顥夐柣锝呭槻閳规垿宕卞▎鎰暦闂備礁鎲″ú锕傚礈濞嗘挸鐒垫い鎺嗗亾闁绘牕銈稿濠氭晲閸涘倻鍠栧畷妤呭礂閸忚偐妲戠紓鍌欒兌閸嬫捇宕曢幎钘夎Е閻庯綆鍠栨闂佸憡娲﹂崹鎵不濞戙垺鐓冮弶鐐村閸忓苯霉閻撳骸顏柡灞稿墲閹峰懘宕妷銉㈠徍婵犳鍠栭敃銉ヮ渻閽樺鏆︽い鎰剁畱缁€瀣亜閹哄秶鍔嶉悗姘－缁辨捇宕掑▎鎴М濡炪倖鍨靛Λ婵嬬嵁閹扮増鍤掗柕鍫濇川閻掑潡姊洪崷顓炲妺妞ゃ劌妫濆鎻掆攽鐎ｎ偆鍘遍柣蹇曞仧閸嬫捇鎯冮幋鐐簻闁挎棁顕у顕€鏌熼鐓庢Щ妞ゎ厹鍔戝畷姗€顢旈崱鈺佹櫔闂傚倷娴囬鏍窗閹烘绀堟繝闈涚墢缁犳棃鏌ｉ弮鍌氬付闁绘帒鐏氶妵鍕箳閸℃ぞ澹曟俊鐐€ら崑鍕崲閹邦喖寮叉俊鐐€曠换鎰板箠鎼淬垻顩锋い鎾卞灪閳锋垿鏌涘┑鍡楊伌婵℃彃鍚嬬换娑欏緞鐎ｎ偆顦ㄥ銈冨妸閸庨潧鐣烽崼鏇ㄦ晢濞达絽寮剁€氬ジ姊绘担鍛婅础妞ゎ厼鐗忛埀顒佺▓閺呮繃绔熼弴銏犵濞达絽婀遍崢閬嶆⒑闂堟侗鐒鹃柛搴＄－缁柨煤椤忓懐鍙?
                  if (!isCurrentMonth) return <div key={key} className="min-h-[85px] flex justify-center p-2 opacity-30"><span className="text-sm text-slate-400">{format(d, "d")}</span></div>;
                  
                  const isToday = isSameDay(d, today!);
                  const isSelected = key === selectedDay;
                  const holiday = getHolidayLabel(d);
                  const dayTodos = todosByDay.get(key) ?? [];
                  
                  return (
                    <div key={key} ref={isToday ? todayCellRef : null} onClick={() => setSelectedDay(key)} className={`relative rounded-[14px] p-1 transition-all cursor-pointer flex flex-col items-center ${isSelected ? "border border-blue-400" : "border border-transparent hover:bg-slate-50"} min-h-[85px]`}>
                      
                      {/* 闂傚倸鍊搁崐鎼佸磹閹间礁纾归柟闂寸绾惧綊鏌熼梻瀵割槮缁炬儳缍婇弻鐔兼⒒鐎靛壊妲紒鐐劤缂嶅﹪寮婚悢鍏尖拻閻庨潧澹婂Σ顔剧磼閻愵剙鍔ょ紓宥咃躬瀵鎮㈤崗灏栨嫽闁诲酣娼ф竟濠偽ｉ鍓х＜闁绘劦鍓欓崝銈囩磽瀹ュ拑韬€殿喖顭烽幃銏ゅ礂鐏忔牗瀚介梺璇查叄濞佳勭珶婵犲伣锝夘敊閸撗咃紲闂佺粯鍔﹂崜娆撳礉閵堝洨纾界€广儱鎷戦煬顒傗偓娈垮枛椤兘骞冮姀銈呯閻忓繑鐗楃€氫粙姊虹拠鏌ュ弰婵炰匠鍕彾濠电姴浼ｉ敐澶樻晩闁告挆鍜冪床闂備浇顕栭崹搴ㄥ礃閿濆棗鐦遍梻鍌欒兌椤㈠﹤鈻嶉弴銏犵闁搞儺鍓欓悘鎶芥煛閸愩劎澧曠紒鈧崘鈹夸簻闊洤娴烽ˇ锕€霉濠婂牏鐣洪柡灞诲妼閳规垿宕卞▎蹇撴瘓缂傚倷闄嶉崝宀勫Χ閹间礁钃熼柣鏂垮悑閸庡矂鏌涘┑鍕姢鐞氾箓姊绘担鍛婃儓闁活厼顦辩槐鐐寸瑹閳ь剟濡存担鍓叉建闁逞屽墴楠炲啫鈻庨幘宕囶啇濡炪倖鎸鹃崳銉ノ涜濮婂宕掑▎鎴犵崲濠电偘鍖犻崗鐐☉閳诲酣骞嬮悙瀛橆唶闂備礁婀遍崕銈夈€冮幇顔剧闁哄秲鍔庣弧鈧梻鍌氱墛娓氭宕曢幇鐗堢厸闁告侗鍠氶崣鈧梺鍝勬湰缁嬫垿鍩ユ径鎰闁绘劕妯婂缁樹繆閻愵亜鈧垿宕曢弻銉﹀殞濡わ絽鍟悡姗€鏌熺€电浠滅紒鐘靛█濮婅櫣绮欓崠鈩冩暰濡炪們鍔屽Λ婵嬬嵁閸儱惟闁冲搫鍊搁埀顒€顭烽弻锕€螣娓氼垱楔闂佹寧绋掗惄顖氼潖閾忓湱纾兼俊顖氭惈椤酣姊虹粙璺ㄦ槀闁稿﹥绻傞悾鐑藉箣閻橆偄浜鹃柨婵嗛閺嬬喖鏌ｉ幘璺烘瀾濞ｅ洤锕、娑樷攽閸℃鍎繝鐢靛Л閸嬫挸霉閻樺樊鍎愰柣鎾冲暟閹茬顭ㄩ崼婵堫槯濠电偞鍨剁喊宥夘敃閼恒儲鍙忔慨妤€妫楁晶濠氭煕閵堝棙绀嬮柡宀€鍠撶槐鎺楀閻樺磭浜俊鐐€ら崑鍕箠濮椻偓瀵顓兼径濠勫幐婵炶揪绲介幉鈥斥枔閺屻儲鈷戠紓浣诡焽缁犳牠鏌ｅΔ鍐ㄐ㈡い顐㈢箳缁辨帒螣閼测晜鍤岄梻渚€鈧偛鑻晶鎾煕閳规儳浜炬俊鐐€栫敮鎺楀磹閸涘﹦顩锋繝濠傜墛閻撶姵绻涢懠棰濆殭闁诲骏绻濋弻锟犲川椤撶姴鐓熷Δ鐘靛仦閿曘垽銆佸▎鎾村仼閻忕偠妫勭粻銉モ攽閿涘嫬浜奸柛濠冪墵瀵濡搁埡浣叫曢柣搴秵閸犳牜澹曟繝姘厪濠㈣埖绋栫粈瀣瑰鍕煉闁哄本娲濈粻娑欑箾閹傚闂佸憡鍔曞鍫曞箠濞嗘挻鈷掑ù锝堟閵嗗﹪鏌￠崒娆戠獢鐎规洘鍨块獮姗€骞囨担鐟扮槣闂備線娼ч悧鍡椢涘Δ鍐當闁圭儤顨嗛崐鍨叏濡厧甯跺褎鎸抽弻鐔兼煥鐎ｎ亞浼岄梺璇″枔閸ㄨ棄鐣峰Δ鍛殐闁宠桨绀佺粻浼存⒒閸屾瑧鍔嶉柟顔肩埣瀹曟洟顢氶埀顒€顕ｉ幓鎺嗘闁靛繒濮撮崵鎴︽⒑閸濆嫬鏆欓柛濠呭吹婢规洘绺介崨濠勫幗濠碘槅鍨伴悘婵嬪触瑜版帗鐓熼柨婵嗘閵囨繈鏌＄仦绯曞亾瀹曞洦娈曢柣搴秵閸撴稖鈪靛┑掳鍊楁慨鐑藉磻濞戞◤娲敇閻愬秵鐩畷姗€濡搁姀鈽嗘綌婵犳鍠楅〃鍛涘▎寰濆綊宕堕浣叉嫽闂佺鏈悷銊╁礂瀹€鈧槐鎺楊敋閸涱厾浠梺鐟扮畭閸ㄨ棄鐣峰鈧垾锕傚箣閻愮數鈻夐梻鍌欒兌閸樠囷綖閺囥垹纾归柡宥庡弿缂嶆牠鏌￠崶銉ョ仾闁绘挻鐟╅弻锝夊箣閻戝洣绶靛┑鐐茬墛濞茬喖寮诲☉娆戠瘈闁搞儯鍔嶉弳鐘绘⒑闂堟稒鎼愰悗姘嵆閻涱噣骞掑Δ鈧獮銏′繆閻愭潙鍔ゆい銉﹀哺濮婂宕掑▎鎴М闂佺顕滅换婵嗩嚕婵犳碍鏅插璺猴功閿涙瑩姊洪崫鍕枆闁稿鎳庨悾鐑藉矗婢跺瞼顔曢梺鐟邦嚟閸嬬喖銆傞弻銉︾厱闊洦姊婚惌濠冦亜椤忓嫬鏆熼柍褜鍓ㄧ紞鍡樼濠靛绠查柨婵嗩槹閻撶喖鏌ㄩ弴妤€浜鹃梺缁橆殕閹瑰洭鐛崘銊庢棃鍩€椤掑嫬鐓濋柟鎹愵嚙閸ㄥ倹銇勯弮鍌涙珪濞存粠浜濇穱濠囨倷椤忓嫧鍋撻妶澶婂偍濡わ絽鍟粈鍌涙叏濡炶浜鹃梺缁樹緱閸ｏ絽鐣峰鈧、娆戝枈鏉堛劎绉遍梻鍌欑窔濞佳囨偋閸℃あ娑樷枎閹惧磭锛熷銈呯箰閻楀﹪鍩涢幋锔解拻闁割偅纰嶅▍鍛存煟閿旂晫鐭掗柡灞剧☉閳诲氦绠涢弴鐙€鍞烘繝纰樷偓鍐茬骇闁告梹鐟ラ悾鐑芥晲閸℃绐為悗鍏夊亾闁逞屽墴閹線宕奸姀銏紲闂佸憡鎸嗛崘鐐瘔闂佽棄鍟虫ご鎼佸Φ閸曨垼鏁冩い顐枦閸氼偊姊洪崫鍕拱闁烩晩鍨辨穱濠囧箹娴ｈ倽銊╂煏婢跺牆濡奸柣鎾瓷戞穱濠囨倷椤忓嫧鍋撻妶鍡欘洸婵犲﹤鐗嗛悿顔姐亜閺嶃劎鐭岄柣顓烆樀閺岀喖鎮滃Ο鑽ゅ幐闂佺顑嗛幑鍥极閹邦厽鍎熸繝闈涚墢濞夊潡姊绘担绛嬪殐闁搞劍濞婂畷鎴﹀Χ婢跺﹨鎽曢梺鎸庣箓濡瑩宕曢悢鎼炰簻闁哄秲鍔庨惌宀勫冀閿熺姵鈷掑ù锝呮啞閹茬鈹戦鐐毈闁靛棗鍟换婵嬪炊瑜庡Σ顒€鈹戦悙鏉戠仧闁搞劌婀辩划濠氭晲婢跺鍙嗛梺鍝勫暙閸婄懓鈻嶉弴銏＄厱婵せ鍋撳ù婊嗘硾铻為柛娑欐儗閺佸啴鏌曡箛濞惧亾閹颁焦袩闂傚倷鑳堕幊鎾诲箟閿熺姴绠栭柛宀€鍋熷畵渚€鏌涢幇闈涙灈缂佺媴缍侀弻锝呂熼崗鍏兼瘎闂佹寧绋掔划鎾诲蓟閿濆鍋愰柛娆忣槹閸庢捇姊洪崷顓涙嫛闁稿妫濋幆鈧い蹇撴祩濡插墽绱撴担浠嬪摵閻㈩垳鍋熷Σ鎰板箳閹冲磭鍠撶划顓犳偘閳ュ厖澹曢梺鍦劋閹稿墽绮绘ィ鍐╃厵閻庢稒顭囩粻妯好归悩宕団姇闁靛洤瀚伴弫鍌炲箚瑜滈弳顓㈡⒑鐠団€崇仭婵☆偄鍟村顐﹀箛閺夎法鍊炲銈庡幗閸ㄥ墎绱炵€ｎ喗鈷掗柛灞剧懄缁佺増銇勯弴鍡楁噳閸嬫挸鈽夐幒鎾寸彋濡炪們鍨洪悷鈺侇嚕娴犲鏁囬柣鎰暩瀹曞爼姊绘担鍛婃儓缂佸绶氬畷銏ゅ箹娴ｅ摜鍔﹀銈嗗笒閿曪箓鎮鹃悽鍛婄厸閻忕偠顕ф俊鍧楁煃瑜滈崜銊у緤濞差亜鐤炬繝闈涚墢娑撳秵鎱ㄥΟ鍨厫闁抽攱鍨归幉鎼佹偋閸繄鐟查梺鎸庣〒閸犳挾妲愰幒妤€鐒垫い鎺嶈兌閻熷綊鏌嶈閸撶喖鐛崘顔肩伋闁哄倶鍎查～宥夋⒑闂堟盯鐛滅紒杈ㄦ礋瀹曘垽鏌嗗鍡欏幗闂婎偄娲﹀ú鏍ㄧ濠婂喚鐔嗙憸宀€鍒掑▎鎾崇畺闁跨喓濯弫宥嗙節婵犲倹鍣介柨娑欑矒濮婃椽妫冨☉杈╁姼闂佺瀛╁浠嬪箖閿熺姴绀傞柛蹇曞帶瀵寧绻濋悽闈浶㈤悗姘煎枤閺侇喖鈽夐姀锛勫幍閻庣懓瀚晶妤呭吹閸モ斁鍋撶憴鍕８闁告柨绉堕幑銏犫攽鐎ｎ亞锛滃┑鐐村灦閻熝囧汲椤撶姷纾介柛灞捐壘閳ь剚鎮傚畷鎰暋閹冲﹤缍婂畷鍫曨敆婢跺娅旈柣鐔哥矋閺屻劑鎮鹃悜钘夌疀妞ゆ挾濮烽惁鍫濃攽椤旀枻渚涢柛鎾寸洴瀹曟繈鏁冮埀顒勨€旈崘顔嘉ч柛鈩冾殘閻熸劕鈹戦悙瀛樼稇婵炶濡囩划鈺呮偄婵傚寤洪梺閫炲苯澧寸€殿喖顭烽幃銏ゅ礂閸忕厧鍔掓俊鐐€栭崝鏇炍涘▎鎾冲瀭闁秆勵殘瀹撲線鏌涢鐘插姎閹喖姊虹€圭姵銆冮柤鍐茬埣瀹曟繈鏁冮埀顒勨€旈崘顔嘉ч柛鈩冾殘閻熴劑鏌ｆ惔銏犲毈闁告瑥鍟撮獮鍐缂佺姵绋戦埥澶娾枎閹存繂绠炲┑锛勫亼閸婃牠宕濊瀵板﹦鎹勯妸褌绗夐梺鍝勭Р閸斿﹥绂嶅鍫熺厪濠㈣鍨伴崯鐘诲几閸涘瓨鈷戦柛婵嗗濠€鎵磼鐎ｎ偄鐏遍柣蹇斿笧缁辨捇宕掑▎鎴濆闂佹寧宀搁弻宥堫檨闁告挻宀稿畷婵嗏枎閹惧疇鎽曢梺鐐藉劚绾绢參寮抽崱娑欏€甸柨婵嗛婢т即鎷戦柆宥嗏拻濞达絿鐡旈崵鍐煕閵娿儱鑸归摶鐐烘煕閹伴潧鏋旈柍褜鍏涚粈渚€鍩ユ径濠庢建闁糕剝鐟ュ鎶芥⒒娴ｅ憡鍟為柛鏃撻檮缁傚秹鎮欓崫鍕亶闂佽鍎兼慨銈夊煕閹烘鐓曢悘鐐插⒔閹冲懏銇勯敂鑲╃暤闁哄瞼鍠撻崰濠囧础閻愭澘鏋堟俊銈囧Х閸嬫盯鏁冮妸褏涓嶆繛鎴欏灩閸楁娊鏌ｉ弬鍨Щ缂併劊鍎靛缁樻媴閸涘﹤鏆堝┑鐐额嚋缁犳挸鐣烽姀锛勯檮缂佸鐏濋悗顓炩攽閻樼粯娑фい鎴濇閹繝濡烽敂鍓х槇闂傚倸鐗婄粙鎺楁晬瀹ュ棔绻嗛柟缁樺笚閹插摜绱掓潏銊ユ诞妞ゃ垺娲熸慨鈧柍璺虹仌閸ャ劎鍘搁柣蹇曞仜婢ц棄煤鐎涙ǜ浜滈柕蹇婂墲缁€瀣攽閳ュ磭鍩ｇ€规洏鍔戦、娆撳矗閵壯勫瘻闂傚倸鍊搁崐椋庣矆娓氣偓楠炲妾遍柟绛嬪亰濮婅櫣鎷犻垾铏亪闂佺锕ら悘婵嬵敋閿濆棛绡€婵﹩鍘藉▍婊堟⒑閸撴彃浜栭柛銊ヮ煼瀵爼骞栨担鍏夋嫼闂佸憡绻傜€氼厼顔忓┑瀣厱閻庯綆鍋撻懓鎸庮殽閻愬樊鍎忛柣锝忕節閺屽洭鏁傞挊澶屾В闂傚倷绶氬褔鎮ч崱姗嗘闁归棿鑳跺畵渚€鏌″搴″箺闁绘挾鍠愭穱濠囧Χ閸屾矮澹曢梻浣瑰濞诧附绂嶅鍫晪闁挎繂顦拑鐔兼煏婢跺牆鍔﹂柛鐐茬埣濮婃椽宕崟顒€绐涢梺鍝ュТ妤犳悂鍩㈤幘璇参ч柛婊€鐒︾€靛矂姊洪棃娑氬婵☆偅顨婇幃妯绘綇閵娿倗绠氬銈嗗姂閸ㄥ綊顢旈鍡欑＜闁稿本姘ㄦ牎闂侀潧鐗炵紞浣哥暦濮椻偓閸╋繝宕橀妸銉х杽婵犵绱曢崑鎴﹀磹閵堝鍌ㄥù鐘差儏閸ㄥ倿鏌涢…鎴濅簽妞も晛寮剁换婵嬫濞戞艾鈪辩紒鐐劤閵堟悂寮婚妶澶婁紶闁靛闄勫В鍕⒑閸涘﹦鎲块柛瀣崌濮婄粯鎷呯粵瀣異闂佸摜濮甸〃濠囧Υ閸愵喖宸濋弶鍫濆⒔缁嬪繐鈹戦悩缁樻锭妞ゆ垵妫濆畷鎴﹀磼閻愯尙顔愰柡澶婄墕婢х晫澹曢崸妤佺厽妞ゆ劑鍨归顏勄庨崶褝韬┑鈥崇埣瀹曞爼鈥栭鍝勫姦闁哄本绋撻埀顒婄秵閸嬪棝鍩ユ径鎰嚉闁绘劕顕弧鈧梻鍌氱墛缁嬫帡鏁嶅澶嬬厱闁靛牆妫欑粈鍐煏閸パ冾伃鐎殿喗娼欒灃闁逞屽墯缁傚秵銈ｉ崘鈺佲偓鐢告偡濞嗗繐顏紒鈧崼銉︾厱婵☆垳濮村ú銈夋偂濮椻偓閺岀喐娼忛崜褏鏆犵紓浣哄У缁嬫帡濡甸崟顖氱閻犺櫣娲呴妷褎鍋栭柍杞拌閺€浠嬫煟濡椿鍟忛柡鍡樼矌缁辨帗娼忛妸锔绢槹閻庤娲橀崹鍧楃嵁鐎ｎ喗鏅濋柍褜鍓涙竟鏇°亹閹烘挾鍘梺鍓插亝缁诲秴危閸濄儳妫柟顖嗗瞼鍚嬮梺鍝勭灱閸犳牠骞冨鍐炬建闁糕剝顭囬弳銉х磽閸屾瑨顔夐柛瀣崌閺屾稓浠﹂崜褉濮囬梺鍛婄懃缁绘垶绌辨繝鍥ㄥ€峰Λ鐗堢箓濞堫厽绻涚€涙鐭掔紒鐘崇墵楠炲啫螖閸愨晛鏋傞梺鍛婃处閸撴盯藝閵娾晜鈷戦柟鑲╁仜婵″吋绻涚涵椋庣瘈闁诡喕鍗抽、娆撳床婢跺苯鏋斿ù婊勬倐瀵€燁槺濠㈣娲熷濠氬磼濮樺崬顤€缂備礁顑嗙敮锟犵嵁婢舵劕绠瑰ù锝呮贡閸樹粙姊洪幐搴㈢５闁稿鎹囬弻锝呂旀担鐟扮濡炪値鍋勭换鎰弲濡炪倕绻愮€氼噣顢欓幇鐗堚拺缂備焦锚婵牏鎲搁弶鍨殲闁逛究鍔岄悾婵嬪礋椤戣姤瀚奸梻浣告啞缁嬫垿鏁冮妷鈺傚亗闁靛璐熸禍婊堟煥閺冨倸浜鹃柡鍡╁墴閺岋絽鈽夐崡鐐寸仌缂備胶濮甸惄顖炵嵁濡粯濯撮悷娆忓娴犮垹顪冮妶鍐ㄧ仾婵☆偄鍟悾鐑藉Ω閳哄﹥鏅滈梺鍛婁緱閸欏孩瀵奸弽顓熲拻闁稿本鑹鹃埀顒佹倐瀹曟劙骞栨担鍝ワ紮闂佸綊妫块悞锕傚磻鐎ｎ喗鐓曢柟浼存涧閺嬫盯鏌ｉ妶鍥т壕缂佺粯鐩獮瀣枎韫囨洑鐥梻浣侯焾妤犳悂鏁冮妷褎宕叉繝闈涙川缁♀偓闂佺鏈划宀劼烽埀顒勬⒒娴ｈ櫣甯涢柟姝岊嚙鐓ゆ俊顖濆吹閳瑰秴鈹戦悩鍙夌ォ闁轰礁绉电换娑㈠箣閻戝洣绶甸梺鎼炲€曢鍛粹€旈崘顔嘉ч柛鎰╁妼婵骸顪冮妶蹇擃洭闁轰浇顕ч锝囨嫚瀹割喖鎮戦梺鎼炲劘閸斿矂鎮垫导瀛樷拺闁兼祴鏂侀幏锟犳煕鎼达絾鐒挎い锔芥尦閺屽秷顧侀柛鎾村哺椤㈡瑩寮介鐐电崶濠德板€曢幊搴ｇ不娴煎瓨鐓ｉ煫鍥风到娴滄繈鏌涘▎蹇曠闁哄苯绉烽¨渚€鏌涢幘璺烘灈鐎殿喖顭锋俊鎼佸Ψ閵忊槅娼旀繝纰樻閸垳鎷冮敂鐣岊浄闁绘挸瀹弮鍫熷亹闂傚牊绋愮划鍫曟⒑缂佹﹩娈曢柟鍛婃倐閿濈偠绠涢弴鐘碉紲濠碘槅鍨甸褔顢撻幘缁樷拺闁诡垎鍛唺闂佺娅曢幐鍓у垝椤撱垺鏅搁柣妯绘灱閹锋椽姊洪崷顓х劸閻庢稈鏅犻幆鍐箣閿旂晫鍘介梺闈涱樈閸犳洜鑺遍悾宀€纾奸弶鍫涘妼濞搭喖鈹戦鐟颁壕闂備胶绮…鍫焊濞嗘搩鏁婇柟杈鹃檮閳锋帒霉閿濆懏鍟為柟顖氱墦閺岀喖宕橀弻銉ュ及闂佽鍠撻崕鑼紦閻ｅ瞼鐭欓悹鎭掑妿閺嗩偊姊绘担椋庝覆缂佽弓绮欓幊鐔碱敍閻愭彃鍤戦梺鍓插亞閸犲秶鎹㈤崱妯镐簻闁哄秲鍔庣粻鏍煏閸℃鏆欐い顓℃硶閹叉挳宕熼鍌ゆК闂備礁鐤囬～澶愬垂閸ф绠栨繛鍡樻尰閸ゆ垶銇勯幒鍡椾壕濡炪倧绲惧钘夘潖閾忚瀚氶柤纰卞墰椤斿绱撴担绛嬪殭闁绘妫濋、姘舵晲閸モ晝鐓撻柟鐓庣摠閹稿锝炲鍛斀闁绘劕寮堕ˉ婊呯磼婢跺﹦锛嶉柤楦夸含閹风姴顔忛钘夌槣闂備線娼ч悧鍡椢涘▎鎴滅剨妞ゅ繐鐗婇悡鏇㈡煏婵犲繘妾柕鍥ㄧ箘閳ь剚顔栭崳顕€宕戞繝鍌滄殾闁跨喓濮甸崐鐑芥煕閹扳晛濮傞柛娆忓閳ь剝顫夊ú姗€宕曟總鍢庛劑宕掗悙鎼濡炪倖甯掗ˇ顖涙櫠椤栨稏浜滈柕濠忕到閸旓箓鏌熼鐣屾噮闁逞屽墰閺佹悂鈥﹂崼銉稏鐟滄柨顫忓ú顏呭仭闁哄瀵т簺闂備胶顢婂▍鏇㈡晝閵忋倗宓佸┑鐘叉搐閸愨偓閻熸粌顦靛銊︾鐎ｎ偆鍘遍梺鍝勬储閸斿本绂嶅鍕╀簻妞ゆ劑鍨洪崰妯绘叏婵犲啯銇濈€规洦鍋婂畷鐔碱敆娴ｇ懓顏板┑鐘垫暩閸嬫稑顕ｉ崜浣瑰床闁告洦鍘奸崹婵嬫偣閸ャ劎銈存俊鎻掔墛缁绘盯宕卞Ο铏逛患闂佷紮绠戦悧鎾愁潖濞差亜宸濆┑鐘插€搁～搴ㄦ⒑缁嬫鍎愰柟绋垮⒔濡叉劙鎮欓弶鎴犵獮闁诲函缍嗛崜娑㈡儊閸儲鈷戞慨鐟版搐閻忓弶绻涙担鍐插椤╅攱绻濇繝鍌滃闁绘挻娲橀幈銊ヮ潨閸℃鈷掗梺绋块缁绘垿濡甸崟顖ｆ晝闁靛繈鍨婚鎺楁倵鐟欏嫭绀堥柛蹇旓耿閵嗕礁顫滈埀顒勫箖閵忕姷鏆嬮柟娈垮枛閹煎憡绻濋悽闈浶ラ柡浣告啞缁绘盯鍩€椤掍胶绠惧ù锝呭暱濞诧箓宕戠€ｎ喗鐓曢柍鈺佸暟閳藉鏌涢幋鐘测枅闁哄本鐩、鏇㈠Χ閸涱喚鈧櫣绱撴担绛嬪殭婵☆偅鐟╂俊鐢稿礋椤栨艾鍞ㄩ梺闈浤涢埀顒佹叏閸ヮ剚鈷戦梻鍫熺⊕瀹告繈鏌涢悩鍐插闁瑰箍鍨归埥澶愬閻樻妲梻浣虹帛閹哥霉闁垮顕遍悘鐐缎掗弨鑺ャ亜閺冨倶鈧寮ㄧ紒妯圭箚闁绘劖澹嗛惌娆撴煟濞戝崬娅嶇€殿喕绮欓、姗€鎮㈢亸浣镐壕闁绘垼濮ら悡娆戠磽娴ｅ顏呯┍椤栫偞鐓熼幖娣灪缂嶆垿鏌嶇憴鍕伌闁诡喒鏅犲畷褰掝敃閿濆棛妲戦梻鍌欒兌椤牓顢栭崱娑欏剮妞ゆ牜鍋涢弸渚€鏌涢幇闈涙灈閸ュ瓨绻濋姀锝嗙【妞ゆ垵鎳忕粋鎺撶附閸涘ň鎷虹紓鍌欑劍閿氶柣蹇氶哺娣囧﹪顢曢姀鐙€浼冮梺鎸庣箘閸嬨倕鐣烽妸褉鍋撳☉娆樼劷闁告瑥妫楅埞鎴︽偐缂佹ɑ閿┑鈽嗗亝椤ㄥ﹪銆佸Δ鍛潊闁靛牆妫涢崢鎾绘煟閻樺弶绌块悘蹇旂懇閹偤骞栨担鍦幐閻庡厜鍋撻悗锝庡墰琚﹂梻浣筋嚃閸犳帡寮插鍐剧劷闊洦渚楅弫鍐┿亜閹扳晛鐏╅棅锕傛⒒閸屾艾鈧兘鎮為敃鍌氱畺闁割偅娲栫粈澶屸偓鍏夊亾闁告洦鍓欐禍顖炴⒑缂佹ɑ灏悗鍨浮瀹曠敻寮撮姀鈥充化闂佹悶鍎滈崟銊︾亞闂備礁鎲￠懝楣冾敄婢舵劕钃熸繛鎴欏焺閺佸啯銇勯幇鍨窔缂併劎鍘ч—鍐Χ閸涙惌鈧绻涘顔煎箹妞ゎ偄绻掔槐鎺懳熺拠宸偓鎾绘⒑閸涘﹦鈽夐柨鏇樺€濆鎶藉醇閵夛腹鎷洪柣鐔哥懃鐎氼參宕愰幇顔剧＜闁绘ê纾晶顏堟煟閿濆洤鍘撮柟顔ㄥ洤閱囬柣鏂垮槻婵¤櫕淇婇悙顏勨偓銈夊储閻ｅ本鏆滈柣鎰暩閻瑩鐓崶銊р姇妞ゃ儱锕ラ妵鍕箛閳轰胶浠炬繝銏ｆ硾鐎氼喚妲愰幒鏂哄亾閿濆骸浜滄繛鎼枟椤ㄣ儵鎮欓崣澶樻＆闂佽鍠楅悷鈺呭箖濠婂吘鐔告姜閹殿喗鏆版繝鐢靛Х閺佹悂宕戝☉妯滄稑螖閸愨晛搴婇梺閫涘嵆閸嬪﹪寮崒鐐寸厓闁告繂瀚崳娲煟閹捐泛鏋戠紒缁樼箞濡啫鈽夊▎蹇旑仩闁诲氦顫夐幐绋课涘▎鎾崇疄闁靛濡囩弧鈧梺鍛婂姀閺傚倹绂掗姀銈嗗€甸悷娆忓婢跺嫰鏌涚€ｎ亷宸ラ柣锝囧厴閹垻鍠婃潏銊︽珨闂備礁鎲℃笟妤呭窗濞戙垹鐤剧憸鏂款潖婵犳艾纾兼繛鍡樺笒閸樷€愁渻閵堝骸骞栭柣妤€绻橀崺鈧い鎺嶈兌閳绘捇鏌￠崨顔炬创闁炽儲妫冨畷姗€鍩￠崘鐐カ闂佽鍑界紞鍡樼濠靛柈锝夘敆閸曨兘鎷洪梻渚囧亞閸嬫盯鎳熼娑欐珷妞ゆ牜鍋為悡蹇涙煕閵夋垵鍠氭导鍐ㄎ旈悩闈涗沪閻㈩垱甯￠、妯荤附缁嬭法鍊炲銈呯箰濡稑鐣风捄琛℃斀闁绘ê鐏氶弳鈺呮煕鐎ｎ偆娲撮柟顔ㄥ嫮绡€闁告洦鍋勯悘濠囨⒑鐟欏嫬绀冩い鏇嗗洦瀚呴柣鏂垮悑閻撳啴鏌曟径鍫濆姢闁挎稑绉归弻锟犲幢濡や緡妫﹂梺璇″枟椤ㄥ﹪寮幇顓熷劅闁炽儲鍓氬楣冩煟閻愬鍟茬紒鑼舵硶濡叉劙骞樼拠鑼紲濠电偛妫欑敮鎺楀储閳╁啰绡€婵炲牆鐏濋弸銈夋煛娴ｅ壊鐓兼鐐叉瀹曠喖顢涢敐鍡樻珫婵犳鍠楅…鍥储瑜嶉埢鎾诲Ω閵夘喗瀵岄梺闈涚墕濡瑧澹曢悽鍛婄厱閻庯綆鍋呭畷宀勬煛鐏炲墽娲撮柛鈺冨仱楠炲棜顦卞瑙勬礀閳规垿鏁嶉崟顐℃澀闂佺锕ラ悧婊堝极椤曗偓楠炴帡寮崫鍕濠殿喗顭囬崢褍顕ｉ閿亾鐟欏嫭绀冩繛鍙夌墵椤㈡﹢宕楅悡搴ｇ獮闁诲函缍嗛崜娆撶嵁瀹ュ鈷戦柛婵嗗濡叉悂鏌ｅΔ浣瑰暗缂侇喖顭峰鍊燁檨闁诲氦鍩栭妵鍕即濡も偓娴滈箖姊洪崫鍕効缂傚秳绶氶悰顔嘉熺亸鏍т壕婵炴垶鐟悞鑺ャ亜閿斿灝宓嗘慨濠冩そ瀹曨偊宕熼鐘辩礃闂備礁鎽滄慨鐢告偋閻樿崵宓侀柛鎰电厛閻撱儵鏌涜箛鎾斥挃闁哥姵鎹囬獮蹇涙偐缂佹ê娈ゅ銈嗗笒椤︽澘鈻撻崷顓犵＝闁稿本鑹鹃埀顒佹倐瀹曟劙鎮滈懞銉モ偓鍧楁煥閺囩偛鈧爼鍩€椤掆偓閸熸潙鐣烽崡鐐嶆棃宕橀埡鍌滄殾闂傚倷绀佺紞濠偽涚捄銊х焼濞撴埃鍋撻柟閿嬪灴閹垽宕楅懖鈺佸箺闂備礁鎼崯顐﹀磹閻㈢绠柨鐔哄У閻撴稑霉閿濆懏鎲搁弽锛勭磽娴ｈ櫣甯涢柣鈺婂灦閻涱喚鈧綆鍠楅崐鐑芥煕椤垵浜滄繛鍛囧嫮绡€缁剧増蓱椤﹪鏌涚€ｎ亜顏€规洦鍨跺鍫曞箣椤撶喓绋侀梻浣虹帛閸ㄦ儼鎽繝娈垮枟缁捇寮婚悢灏佹灁闁割煈鍠楅悘鍫熺節绾版ǚ鍋撻懠顒傜厯濠殿喖锕ュ钘夌暦閵婏妇绡€闁告劧绲剧€氬姊绘担钘夊惞闁哥姴妫濆畷鏇㈡偨缁嬭法鐣烘俊銈忕到閸燁垶宕愭繝姘參婵☆垳灏ㄧ槐姘舵煃閸濆嫭鍣洪柣鎾冲暣閺屾稑鈹戦崱妤婁紥闂佽　鍋撳┑鐘崇閻撴盯鏌涘鍐ㄦ殶缂佸鍠楅幈銊︾節閸涱噮浠╃紓浣介哺鐢帟鐏掗棅顐㈡祫缁茶偐鑺辨繝姘厽闁挎繂娲ら崢瀛樸亜閵忊槅娈滅€规洜鍠栭、鏇㈠閻樻剚鍚囬梻鍌氬€风粈浣圭珶婵犲洤纾诲〒姘ｅ亾鐎规洘娲熷濠氬Ψ閵壯冨箞闂備礁婀遍崕銈夈€冮崱娑欏亗闁哄洢鍨洪崐鍫曟煟閹邦厽缍戠紒鈧崘顭戠唵閻熸瑥瀚搁懓鍧楁煛鐏炵晫啸妞ぱ傜窔閺屾盯骞樼捄鐑樼亪闁芥鍠栭弻鐔煎箲閹邦厾銆愰梺鎼炲妽缁诲牓寮诲☉銏╂晝闁靛牆鎳忛悗鐐節濞堝灝鐏￠柟鍛婂▕瀵鈽夐姀鈩冩珕闁荤姴娲﹁ぐ鍐不婵犳碍鍋℃繝濠傚椤ュ鏌涚€ｎ偅灏甸柟骞垮灩閳规垹鈧綆鍋勬禒娲⒒閸屾氨澧涢柛鎺嗗亾闂侀潧楠忕槐鏇犵不妤ｅ啯鍊堕柣鎰絻閳ь剚鎮傞崺鈧い鎺嶇贰濞堟洜绱掗弮鍌氭灈鐎殿喗鎸抽幃銏ゆ惞閸︻厽顫屽┑鐘愁問閸犳鏁冮埡鍛偍濡わ絽鍟崒銊╂⒑椤掆偓缁夌敻鍩涢幋锔界厸闁稿本锚閸旀粍绻涢崨顓熷殗闁哄本鐩幃銏㈡崉閸濆嫮銈梻浣虹《閺傚倿宕曢幓鎺濆殫闁告洦鍋嗛弳鍡涙煃瑜滈崜娑欑珶閺囩喓闄勯柛娑橈功閸樼敻姊绘笟鍥у伎缂佺姵鍨甸锝夋倷椤掑倻顔曢梺鍓插亞閸犳捇鎯岄幒妤佺厸閻忕偟纭堕崑鎾崇暦閸ャ劍鐣烽梻渚€鈧偛鑻晶瀵糕偓瑙勬磻閸楀啿顕ｆ禒瀣垫晣闁绘劘鍩栭幉浼存⒒娴ｈ鍋犻柛搴㈡そ瀹曟粌顫濈捄铏规煣濠电娀娼ч鍡涙偂閸愵亝鍠愭繝濠傜墕缁€鍫ユ煟閺傚灝鎮戦柛瀣戦妵鍕棘閹稿寒娼旈梺鍝勫暙閻楀棗顔忓┑鍥ヤ簻闁哄啠鍋撻柛搴㈠▕閻涱噣宕奸悢铏圭槇闂佹眹鍨藉褎绂掑鍕箚妞ゆ劧缍嗗▓姗€鏌熼獮鍨伈妤犵偞甯″顕€宕掑▎鎴犳喒闂傚倷娴囬崑鎰板煕閸儱绀堟繛鎴炶壘椤ユ岸鏌ゅù瀣珖缁炬崘妫勯湁闁挎繂鐗滈崵鍐煟閹烘梹娅曠紒杈ㄥ浮閹晛鐣烽崶褉鎷＄紓鍌欐祰妞村摜鏁悙鍨潟闁圭儤鍤﹂悢鍏煎殐闁冲搫鍟鏍⒑鐠囧弶鍞夋い顐㈩槸鐓ゆ俊顖氬悑閺嗘粓鏌熼悜妯镐粶闁逞屽墾缁犳挻淇婇幖浣哥厸濞达絼璀﹀Σ浼存⒒娴ｈ櫣甯涢柛鏃撶畵瀹曟粌顫濇潏顭戝仺濡炪倖鍔ч梽鍕煕閹烘鐓曢悘鐐村礃婢规﹢鏌嶈閸撴盯宕楀鈧獮濠偽旈崨顓狀槶婵炶揪绲块…鍫ユ倶婵犲偆娓婚柕鍫濇婢ч亶鏌涚€ｎ偆銆掔紒顔碱煼瀵埖鎯旈幘瀛樻澑闂備胶绮敋缁剧虎鍙冮妴鍌炲蓟閵夛妇鍘遍柣搴到婢у海寮ч埀顒勬⒑閸濆嫯顫﹂柛鏃€鍨甸锝夘敋閳ь剙鐣烽幒鎴僵妞ゆ劑鍩勫Λ婊堟⒑鐠囧弶鍞夋い顐㈩槸鐓ら柡宓苯娈ㄩ梺鍛婃尫閻掞箑鐣烽崣澶岀闁瑰瓨鐟ラ悘鈺冪磼閻欏懐绋荤紒缁樼洴瀹曞崬螖閸愵亶鍞哄┑鐐差嚟婵挳濡剁粙娆炬綎缂備焦蓱婵绱掔€ｎ厼鍔甸柛鈺冨仜閳规垿鎮欐０婵嗘疂婵犵鈧櫕鍠樻鐐村灴婵偓闁绘﹩鍋呴弬鈧梺璇插嚱缂嶅棝宕戦幒鎳虫盯宕橀妸銏℃杸闂佺粯鍔栧娆撴倶閿曞倹鐓犵憸鐗堝笧閻ｆ椽鏌曢崱妤€鈧粙濡甸幇鏉跨闁圭虎鍨辩€氬ジ姊绘担绛嬪殐闁搞劌閰ｅ畷銊╊敍閿濆懏鏆梻鍌氬€搁崐椋庣矆娴ｈ鍎熸繝濠傛噹缁躲倕霉閻樺樊鍎滅紓宥嗙墵閻擃偊宕堕妸锕€顎涘┑鐐叉▕娴滃爼寮崒鐐寸厱闁哄洢鍔嬬花浠嬫煟閹邦剨韬慨濠勭帛閹峰懘宕ㄦ繝鍌涙畼婵犵數鍋犵亸娆撳窗鎼淬劉鈧箓宕堕宥嗏枌闁诲氦顫夊ú妯煎垝閹捐钃熼柛鈩冾殢閸氬鏌涢垾宕囩閻庢艾銈稿缁樻媴閸濆嫬浠樺銈庡亝濞茬喎鐣烽幇鏉垮嵆闁靛繒濮垫潏鍫ユ⒑闁偛鑻晶瀛樻叏婵犲啯銇濈€规洏鍔嶇换婵囨媴閾忓湱鐣抽梻鍌欑窔濞艰崵绱為崱娑樼獥闁哄稁鍘搁埀顒婄畵瀹曞爼顢楁担闀愮盎闂備胶顭堢换鎰版儍閻戣棄绠繛宸簼閳锋垿姊婚崼姘珔闁伙附绮撻弻娑樜熼幁鎺戜划閻庤娲樼换鍕焵椤掑﹦绉甸柛瀣╃劍缁傚秴顭ㄩ崼鐔哄帾婵犵數鍋涢悘婵嬪礉濠婂牊鐓曢柨婵嗘处濞呮洜绱掓潏銊ユ诞妞ゃ垺鐟ч崰濠冩綇閳轰焦鍊梻鍌欐祰椤曟牠宕伴幘璇插瀭闁芥ê顦遍弳锔戒繆閵堝懏鍣洪柛瀣€块獮鏍偓娑欌棨椤忓懐顩插Δ锝呭暞閻撶喖鏌曡箛鏇炐ｉ柛鐔哄仱閺岋綁骞橀崡鐐插缂備胶绮换鍫澪涢崘銊㈡婵炲棙蓱閿涘棙淇婇悙顏勨偓鏇犫偓娑掓櫊閵嗗啴宕ㄧ划鍏夊亾閿曞倹鍤勬い鏍电稻姝囨繝鐢靛О閸ㄥ骞婇幘婢勬稑鈹戠€ｎ剙绁﹂梺鍛婂姦閸ｎ噣寮€ｎ喗鐓冪憸婊堝礈閻斿鍤曟い鎰剁畱绾惧ジ鏌ｉ幇顓熺稇濞寸姴銈搁幃妤呭礂婢跺﹣澹曢梻渚€鈧偛鑻晶鎾煙椤栨瑧绐旂€规洜鍘ч埞鎴﹀礃閳哄倹婢戦梻鍌欒兌缁垶宕濆Ο闂寸剨婵炲棙鍔栧▍鐘绘煛閸ャ儱鐏柣鎾跺枛閻擃偊宕堕妸锔规嫽缂備胶濮烽崑鐔煎焵椤掍緡鍟忛柛鐘冲哺閳ワ箓宕奸妷銉у弨婵犮垼鍩栭崝鏇綖閸涘瓨鐓ユ繛鎴灻鈺冣偓娈垮枟婵炲﹤顫忕紒妯诲闁告稑锕ラ崕鎾斥攽閻愰鍤嬬紒鐘虫崌瀵偆鈧綆鍠楅埛鎴︽煕濞戞﹫鏀婚柍閿嬪姉閻ヮ亪寮剁捄銊愌冣攽閿涘嫭鏆€规洜鍠栭、娑㈡晲閸℃ɑ鐝曢梻鍌欑閹测€趁洪敃鍌氱；闁告侗鍘搁弸鏃堟煠绾板崬澧扮痪鎹愭闇夐柨婵嗘祩閻掗箖鏌嶈閸撴瑥锕㈤柆宥呮瀬妞ゆ洍鍋撻柟顔界懇瀹曨偊宕熼鐐残曞┑锛勫亼閸婃牜鏁幒妤佹櫇闁挎柨澧介惌鎾绘煟閵忕姵鍟為柣鎾存礋閺岀喖骞嗚閸ょ喖鏌熼崘鍙夊櫧缂佽鲸甯￠、娆戞兜閻ゎ垰鎯堥梻浣芥〃缁€渚€宕弶鎴犳殾闁圭儤鍨熷Σ鍫ユ煙閻戞ɑ灏い蹇撶秺濮婂宕掑▎鎴М闂佺顕滅槐鏇㈠箲閵忋倕纾兼繝褎鍎虫禍鐐叏濡厧甯舵繛鍛Ч閺屾盯鍩為崹顔句痪閻庡灚婢樼€氫即鐛崶顒夋晣闁绘ɑ褰冪粻鐐测攽閻樻鏆俊鎻掓嚇瀹曞綊寮堕崠陇鈧潡姊洪鈧粔鐢稿磿濡や胶绠鹃柛鈩兠悘宥夋煕鐎ｎ偅灏甸柟鍙夋尦瀹曠喖顢楅崒銈喰為梻鍌欑閹测€愁潖瑜版帗鍋￠柍鍝勬噽瀹撲線鏌涢幇鐢靛帥闁绘挶鍎甸弻娑㈩敃閵堝懏鐎诲┑鐐茬墢閸犳牕顫忓ú顏咁棃婵炴垵纾涵鈧梻浣告啞閸旀垿宕濇惔顭戞晣闁兼祴鏅濈壕浠嬫煕鐏炴崘澹橀柍褜鍓氶幃鍌氱暦閹版澘绠瑰ù锝呮憸閿涙瑩姊虹紒妯虹伇濠殿喓鍊濆畷鎰板锤濡や胶鍙嗛梺鍝勬川閸嬫盯鍩€椤掆偓缂嶅﹤顕ｉ弻銉晜闁糕剝鐟ч敍婵嬫⒑缁嬫寧婀伴柣鐔濆洤绀夌€广儱妫庢禍婊堟煏婵炲灝鍔滄い銉у█閺屸剝绗熼崶褎鐏堥柧缁樼墵閺屾稑鈽夐崡鐐茬闂佹寧娲栭崐褰掓偂閺囥垺鐓涢柛銉ｅ劚婵″ジ鏌ｈ箛娑楁喚闁哄备鍓濋幏鍛矙閹稿孩顔掗梻浣告惈鐞氼偊宕濆畝鍕厴闁硅揪绠戦獮銏′繆椤栨粌鍔嬫い蹇曞█濮婄粯绗熼埀顒勫焵椤掍胶銆掗柣顓熺懄缁绘稒鎷呴崘鍙夋悙闁绘挻锕㈤弻鐔告綇閹呮В闂佽桨绀侀敃锕傛儉椤忓牜鏁囬柣鎰级浜涘┑鐘愁問閸犳绮欓幘鑸殿潟闁规儳顕悷褰掓煕閵夋垵瀚ぐ顖炴⒒娴ｈ鍋犻柛鏂跨焸閹儲绺介崨濠備粧濡炪倖妫佸▔鏇㈡偪閳ь剙鈹戦悙鏉戠仸闁挎氨绱掗幇顓犫槈妞ゎ亜鍟存俊鍫曞幢濡厧寮冲┑鐘媰閸屾粎鐓撳Δ鐘靛仜閿曘倝鍩為幋锕€骞㈤柍鍝勫€搁惁婊堟⒒娓氣偓濞佳囨偋閸℃あ娑樷槈濞嗘劖鐝峰銈嗗笒閸婅崵澹曢崗绗轰簻闁哄倸鐏濋幃鎴炵節閳ь剚瀵肩€涙鍘垫繛鎾磋壘閻忔繃淇婇悾宀€纾奸弶鐐村閻瑧鈧娲忛崝宥囨崲濞戙垺鍊锋い鎺嗗亾妞ゅ繐缍婂缁樻媴閽樺鎯炴繝娈垮枟濞兼瑧鍙呴梺鎸庢磻闂勫秵绂嶈ぐ鎺撶厱闁逛即娼у▍姗€鏌℃担鍛婎棦闁哄本娲濈粻娑氣偓锝庝簽娴煎嫮绱掗悙顒€鍔ら柕鍫熸倐楠炲啫螖閸涱喗娅滈柟鐓庣摠缁诲嫰寮弽銊х瘈闁冲皝鍋撶€广儱鎷嬪ú顓㈡⒑闁偛鑻晶顖涖亜閺冣偓閻楃姴鐣烽弶璇炬棃宕熼埡鈧Ч妤呮⒑閸涘﹤濮﹂柛鐘冲浮閸┾偓妞ゆ帒锕﹂悾闈涒攽閳╁啯鍊愰柛鈹惧墲閹峰懘宕妷褍鏄ユ繝纰夌磿閸嬫垿宕愰弽褜娼栧┑鐘宠壘閸屻劎鎲歌箛娑欏殟闂侇剙绉村敮闂佹寧鏌ㄦ晶浠嬫儊閸儲鈷戞慨鐟版搐閻忓弶绻涙担鍐插椤╃兘鏌ㄩ弴鐐测偓褰掓偂閺囥垺鐓忓┑鐐茬仢閸斻倝鏌涢埡瀣М闁哄瞼鍠栭、娆撴倷椤掑倸濮芥俊鐐€х粻鎴︻敋椤撱垹鐒垫い鎺嶇贰閸熷繘鏌涢悤浣镐喊鐎规洘鍎奸ˇ鎾煕閺冩挾鐣辨い顏勫暣婵″爼宕卞Δ鍐噯闂佽瀛╅崙褰掑矗閸愵喖鏄ユ繛鎴欏灩缁狅綁鏌ㄩ弮鍌涙珪闁告鏁诲娲礂閼测斂鍋為梺鍝勬噺缁嬫帞绮嬮幒鎴叆闁割偆鍠撻崢閬嶆⒑閸濆嫬鈧悂骞栭锝囶洸濡わ絽鍟埛鎺楁煕鐏炲墽鎳呮い锔肩畵閺岀喎霉鐎ｎ亜鈷夌紓浣诡殘閸犲氦鐏冮梺鍛婁緱閸樺ジ鎮楅銏♀拺闁告稑顭▓姗€鏌涙繝搴′喊妤犵偞甯￠獮姗€寮堕幋婵單ら梻鍌欑窔濞佳団€﹂銏″殘鐟滅増甯掔粻顖氣攽閻樺磭顣查柍閿嬪灩缁辨帞鈧綆鍋勯婊勭節閳ь剚瀵肩€涙鍘介梺缁樻⒐缁诲倸煤閵堝洨鐭嗗璺哄閸嬫捇鐛崹顔煎濡炪倧缂氶崡鎶藉箖閳ユ枼鏋庨柟鎵虫櫃缁ㄥ姊洪崫鍕殭婵炲眰鍊栫粋宥堛亹閹烘挾鍘遍梺鍐叉惈椤戝洭骞冩總鍛婄厓鐟滄粓宕滃┑瀣剁稏濠㈣泛鈯曢崫鍕庣喐绺介懞銉︺仢鐎殿喕绮欓、鏇㈠閻樺灚鐓ｅ┑鐘殿暜缁辨洟宕戦幋锕€纾归柡鍥╁У瀹曟煡鏌熼柇锕€鏋撻柛瀣尭椤繈鎮℃惔銏㈠綆闂佽姤蓱缁诲啴濡甸崟顖氱閻犻缚妗ㄥЧ妤呮⒑鐞涒€充壕闂佸吋浜介崕顖涚濠婂牊鐓涢柛鎰╁妼閳ь剙顭烽獮妤呭磼閻愬鍘介梺鍦劋閺屻劍绂嶉崜褏纾肩紓浣诡焽閳洜鈧灚婢樼€氼噣鍩€椤掑﹦绉甸柛蹇旂懇閸┾偓妞ゆ帊绀佺粭褏绱掓潏銊ユ诞妞ゃ垺鐟ラ埢搴ㄥ箚瑜庨鍕繆閻愵亜鈧倝宕戦崨顖涘床闁割偁鍎辩粻鐘崇節婵犲倻澧涢柛瀣ㄥ姂濮婂宕奸悢琛℃缂備胶濮靛钘夘潖婵犳艾纾兼繛鍡樺焾濡差喚绱撻崒姘毙㈤柨鏇ㄤ簻閻ｇ兘骞嬮悙鐢电槇闂佹悶鍎滈崘銊ゆ喚婵犲痉鏉库偓褏寰婃禒瀣柈妞ゆ劏鎳ｈ瀹曪絾寰勬径宀€鐣炬俊鐐€栭悧妤呭传鎼淬劌纾婚柕濞炬櫆閻撶喖鏌ｉ弮鍌氬付濞存粈鍗抽弻锝夊箻閸楃偛濮﹂梺鍝勬湰閻╊垰顕ｉ幘顔嘉╅柕澶堝劤椤旀帡姊绘担铏瑰笡闁瑰憡鎮傝棟闂傚牊渚楀鏍ㄧ箾瀹割喕绨诲ù鑲╁█閺屾盯寮撮妸銉ョ婵炲鍘уú顓烆潖濞差亜浼犻柕澶堝剾閿濆鐓熸俊銈呭暙閳诲牓鏌熼璇插祮妞ゃ垺鐟ч崰濠囧础閻愭潙鈧垰鈹戦悩顔肩伇婵炲鐩、鏍幢濞戞锛熷銈呯箰鐎氬嘲銆掓繝姘厪闁割偅绻冮ˉ婊冣攽椤斻劌鎳愮壕濂告煠閼圭増纭鹃柛鏃傛暬閺屾洟宕堕妸銉ヮ潚閻庤娲忛崝搴ㄥ焵椤掍胶鈯曢懣銈夋煙妞嬪海甯涚紒缁樼洴楠炴﹢寮堕幋鐘插Р闂備胶顭堥鍡涘箲閸ヮ剙钃熺€广儱鐗滃銊╂⒑閸涘﹥灏伴柣鈺婂灠閻ｇ兘骞嬪┑鍐╊潔闂侀潧绻嗛埀顒冩珪椤撶儤淇婇悙顏勨偓鏍偋濡ゅ啰鐭欓柟鐑樺灍閺嬪秹鏌ｅΟ鐓庝缓濞存粍绮撻弻鈥愁吋鎼粹€茬盎婵炲濯寸粻鎾诲蓟閿濆绠婚悗娑欘焽椤︿即姊洪崫鍕効缂佺粯绻傞悾宄邦潨閳ь剟寮幇鏉垮窛妞ゆ巻鍋撴い銉﹀哺濮婂宕掑▎鎰偘閻庤娲滈弫璇茬暦娴兼潙骞㈡繛鎴烆焽閿涚喖姊哄Ч鍥х仾闁诡喖鐖奸崺鈧い鎴ｆ硶椤︼附銇勯锝囩疄闁硅櫕绮撳畷褰掝敃閿濆洤绀佸┑鐘垫暩婵即宕归悡搴樻灃婵炴垯鍨洪弲婵嬫煥閺囩偛浜為柡浣革躬閺岀喖鏌囬敃鈧獮妯肩磼閻樿崵鐣虹€殿喖鐖煎畷鐓庘攽閸″繑瀵栭梻浣筋嚃閸犳牠宕ョ€ｎ喖桅闁告洦鍨奸弫鍥煟閹扮増娑ч柍顏嗘暬閹鎲撮崟顒€顦╅梺鍛婃尵閸犳劖绌辨繝鍥х濞达絽鎽滈崢鎼佹⒑缁嬫寧婀伴柣顓у櫍閹晫绱掑Ο鑲╃槇闂佹眹鍨藉褍鐡梻浣瑰濞插繘宕愬Δ鍛劦妞ゆ帊绀侀崵顒勬煕閿濆繒绉鐐叉娴狅箓宕滆閻﹀牓姊洪幖鐐插姌闁告柨閰ｅ畷銏ゎ敂閸啿鎷虹紓渚囧灡濞叉牗鏅堕弻銉︾叆婵浜壕鍏间繆閵堝嫮鍔嶉柣銊﹀灩缁辨帗娼忛妸銉ь儌缂備浇椴哥敮鎺曠亽闂佸吋绁撮弲婵嬪汲閵堝棔绻嗛柣鎰典簻閳ь兙鍊濆畷鎴﹀川椤栨稑搴婇梺鍓插亖閸庮垶鍩€椤戣法顦︽い顐ｇ矒閸┾偓妞ゆ帒瀚粻鏍煃閸濆嫭鍣圭紒鐘垫暬閺岀喖鎮滃Ο铏瑰姼濠电偛妯婇崣鍐潖婵犳艾纾兼慨姗嗗厴閸嬫捇骞栨担鍝ワ紮婵＄偛顑呭ù鐑芥儗閸℃褰掓晲閸涱喛纭€闂佺粯绻嗗▔娑㈠煘閹达附鍋愰柛娆忣槹閹瑧绱掗悙顒€鍔ゆい顓犲厴瀵鈽夊Ο閿嬵潔闂佸憡顨堥崑鐔哥椤撱垺鍊甸悷娆忓缁€鍐煟閹垮嫮绡€鐎殿喛顕ч埥澶愬閻樼數鏉搁梻鍌氬€搁悧濠勭矙閹烘垟鏋旀繛鍡樺姉缁♀偓闂侀潧楠忕徊浠嬫偂閹扮増鐓曢柡鍐ｅ亾闁绘濮撮悾鐑藉箛閻楀牆鈧鏌ら幁鎺戝姢闁告ü绮欏娲偡闁箑娈舵繛鏉戝悑缁诲牓銆侀弮鍫濋唶婵犻潧鐗嗘慨锔戒繆閻愵亜鈧牕顔忔繝姘；闁瑰墽绮悡鐔兼煛瀹擃喕绀佹禒顕€姊虹拠鈥虫珯缂佺粯绻堥妴渚€寮撮姀鈩冩珖闂侀€炲苯澧撮柟顔界懄缁绘繈宕掗妶鍡楃槣闂佽鍑界紞鍡樼椤忓牜鏁佹俊銈勯檷娴滄粓鏌￠崶鑸电窔闁硅尙鍋撻幈銊︾節閸曨厼绗＄紓浣诡殘閸犳牕鐣烽幆閭︽Щ闁诲孩鍐荤紞浣割潖濞差亜绠归柣鎰絻椤牓姊虹紒妯煎⒈闁告鍥舵晪闁挎繂妫涚弧鈧┑顔斤供閸樿棄鈻嶉弽顓熲拺闁告稑锕ユ径鍕瑰鍕疄鐎规洜鍠栧畷姗€顢欑憴锝嗗闂備礁鎲＄粙鎴︽晝閵壯€鍋撻崹顐ゆ噰闁哄本鐩鎾Ω閵夈倗鐩庨梻浣筋嚙妤犲繒鎹㈠┑鍡╂綎闁惧繗顫夌€氭岸鏌熺紒妯轰刊闁告柨顦—鍐Χ閸℃ǚ鎷归梺缁橆殘婵挳鎮鹃悜钘夌缂佹稑顑嗛弲顏堟⒑闁偛鑻晶顕€鏌ｉ敐鍛Щ妞ゎ厹鍔戝畷濂告偄閾氬倻鐩庨梻鍌欑閸氬绮婇幘顔肩柧婵炴垶姘ㄩ惌鍫ユ煥閺囩偛鈧綊鍩涢幋鐘冲枑闁绘鐗嗙粭鎺懨瑰鈧崡鎶藉蓟濞戞鐔煎捶椤撶姷鍘柣搴ゎ潐濞叉ê煤閻旂厧绠栭柕蹇嬪€曠粈鍌炴煠濞村娅呴悽顖炵畺濮婄粯绻濇惔鈥茬盎濠电偠顕滅粻鎴犲弲闂佸搫绋侀崢濂告偂濠靛鐓曟い鎰╁€曢弸宥囩磼鐠囧弶顥為柕鍥у楠炲洨鎹勯搹瑙勑掓繝纰樻閸嬪懘宕归崷顓燁潟?*/}
                      <span className={`text-sm mt-1 mb-1 ${isToday ? "font-bold text-blue-500" : "text-slate-600"}`}>{format(d, "d")}</span>

                      {/* 闂傚倸鍊搁崐鎼佸磹閹间礁纾归柟闂寸绾惧綊鏌熼梻瀵割槮缁炬儳缍婇弻鐔兼⒒鐎靛壊妲紒鐐劤缂嶅﹪寮婚悢鍏尖拻閻庨潧澹婂Σ顔剧磼閻愵剙鍔ょ紓宥咃躬瀵鎮㈤崗灏栨嫽闁诲酣娼ф竟濠偽ｉ鍓х＜闁绘劦鍓欓崝銈囩磽瀹ュ拑韬€殿喖顭烽幃銏ゅ礂鐏忔牗瀚介梺璇查叄濞佳勭珶婵犲伣锝夘敊閸撗咃紲闂佺粯鍔﹂崜娆撳礉閵堝洨纾界€广儱鎷戦煬顒傗偓娈垮枛椤兘骞冮姀銈呯閻忓繑鐗楃€氫粙姊虹拠鏌ュ弰婵炰匠鍕彾濠电姴浼ｉ敐澶樻晩闁告挆鍜冪床闂備胶绮崝锕傚礈濞嗘挸绀夐柕鍫濇川绾剧晫鈧箍鍎遍幏鎴︾叕椤掑倵鍋撳▓鍨灈妞ゎ厾鍏樺顐﹀箛椤撶偟绐炴繝鐢靛Т鐎氱兘宕ラ崨瀛樷拻濞达絿鎳撻婊呯磼鐠囨彃鈧潡鐛径濞炬闁靛繒濮烽鎺旂磽閸屾瑧鍔嶆い顓炴喘瀹曘垽鏌嗗鍡忔嫼闂傚倸鐗婄粙鎾存櫠閺囥垺鐓欓柛鎰叀閸欏嫭銇勯姀鈩冾棃妞ゃ垺锕㈡慨鈧柨娑樺楠炴劙姊虹拠鑼闁稿绋掗弲鍫曟寠婢规繆娅ｉ埀顒佺⊕鑿уù婊勭矒閺屾洝绠涙繝鍌氣拤缂備讲鍋撻悗锝庡枟閻撴稑霉閿濆洦鍤€濠殿喖绉堕埀顒冾潐濞叉牕鐣烽鍕厺閹肩补鍨鹃悢鐓庣畳鐎广儱妫楅崫鐑樻叏婵犲偆鐓肩€规洘甯掗埢搴ㄥ箳閹存繂鑵愬┑锛勫亼閸娿倝宕㈡總鍛婂亱闊洦绋戠粻鏍ㄣ亜閺囨浜惧銈冨灪濞茬喖寮崘顔肩劦妞ゆ帒鍊婚惌鍡楊熆閼搁潧濮囩紒鐘侯潐缁绘盯鏁愭惔鈥愁潻婵犲痉銈呬汗缂佽鲸甯￠幃鈺呮濞戞瑧浜梻浣告惈閻ジ宕伴弽褜娼栭柤濮愬€愰崑鎾绘濞戞﹩妫屽┑鈥虫▕閸犳氨妲愰幘瀵哥懝闁搞儜鍌滅泿缂傚倷绀侀ˇ顖滅礊婵犲偆鍤曢悹鍥ㄧゴ濡插牓鏌曡箛濠冩珕闁哄懏绻堝铏圭磼濮楀棛鍔搁柣蹇撶箲閻燂妇绮嬮幒妤佸殐闁冲搫鍟伴敍婵囩箾鏉堝墽绉い銉︽尵缁絻绠涢弴鐘碉紲闂佺粯顭堝▍鏇犱焊椤撶喆浜滄い鎰╁灮缁犱即鎮￠妶鍡愪簻闊洦鎸搁褏绱掗崡鐐靛煟婵﹥妞藉畷銊︾節閸愵煈妲遍梻浣告啞钃遍柟顔煎€搁锝夊箹娴ｇ鑰垮┑鐐村灦閻熴垽骞忓ú顏呪拺闁告稑锕﹂埥澶愭煥閺囶亞鐣垫鐐诧躬瀹曟﹢顢欑憴锝嗗闂佹眹鍩勯崹濂稿窗濮樿泛绀嗛柣妤€鐗勬禍婊堟煛閸ユ湹绨界紒澶樺枟閵囧嫰濮€閳╁啰顦伴梺杞扮閸熸挳宕洪埀顒併亜閹烘垵鈧鎯岄崱娑欑厱闁硅埇鍔嶉弶鍝劽瑰鍕煉闁哄矉绻濆畷姗€濡搁妷銏犱壕闁荤喐澹嬮弸宥夋煛閸ャ儱鐏柣鎾存礃缁绘盯宕卞Δ鍐唹濡炪們鍎崹娲箞閵婏妇绡€闁告劏鏂傛禒銏ゆ倵鐟欏嫭澶勯柛瀣工閻ｇ兘鎮㈢喊杈ㄦ櫌闂侀€炲苯澧撮挊婵嬫煃鏉炴壆璐版繛鎾愁煼閺屾洟宕煎┑鍡樻婵犵鈧偨鍋㈤柡宀€鍠栧畷姗€鎳犻鍌ゅ敽缂傚倷绶￠崰鏍敄閸涙惌鏁囬柛蹇曞帶缁剁偛鈹戦悩鎻掝伌婵℃彃鐖奸弻锝夋偄閸濄儳鐓€缂備胶绮敮妤冪博閻旂厧鍗抽柣鏃€妞藉顕€姊洪崨濠勨槈闁挎洩绠撳畷銏＄鐎ｎ偀鎷洪梻渚囧亝缁嬫垵鐣甸崱妯肩濞达絽鍟跨€氼厼鈻嶉悩鐐戒簻闁哄洦顨呮禍楣冩⒑閸濆嫭婀伴柣鈺婂灠椤曪綁顢楅崒娑樼彴濠电偞娼欓鍛閻愵兛绻嗛柕鍫濇噹閺嗙偞銇勯锝嗙闁哄瞼鍠栭幃娆擃敆閳ь剚鏅堕鐐寸厱婵﹩鍓﹂崕鏃堟煛鐏炲墽鈽夋い顓滃姂瀹曟﹢濡搁敂绛嬪晥闂傚倷绀侀幉锟犲礄瑜版帒纾诲┑鐘叉搐缁犳牗淇婇妶鍌氫壕闂佸磭绮幑鍥х暦瑜版帩鏁婇柣锝呭缁艾鈹戦敍鍕杭闁稿﹥鐗曢埢鏃堟晝閸屾氨鍊為悷婊冪箻瀹曪綁鍩€椤掆偓閳规垿鎮╅鑲╀紘濠电偛顦扮粙鏍儌瀹€鍕拺缂備焦蓱閻撱儵鏌涘顒夊剶闁诡噯绻濇俊鐑藉煛閸屾埃鍋撻悽鍛婄叆婵犻潧妫欓崳钘壝归悩宕囥€掔紒杈ㄦ尭椤撳ジ宕ㄩ弶娆句純闂備礁鐤囬～澶愬垂閸ф绠栭柍鍝勬噹缁犳稑霉閿濆懏鍟炴繛鍛洴濮婄粯鎷呴崨濠冨枑婵犳鍠氶弫濠氬Υ閸愨晝绡€闁搞儺鐏涢妷鈺傜厱闁逛即娼ч弸娑氣偓鐟版啞缁诲牓骞冨Δ鈧埥澶娾枍椤撗傜凹缂佸倸绉归弻鍡楊吋閸″繑瀚肩紓鍌欑贰閸ㄥ崬煤閺嶃劍娅犻柡灞诲劜鐎氬懘姊洪鈧粔鐢告偂閺囩喓绠鹃柛鈩冾殘缁犲磭绱掗悩鍝勭毢缂佽鲸甯炵槐鎺懳熼崗鐓庡灡婵°倗濮烽崑娑㈩敄婢舵劕绠栨繝濠傜墕閻愬﹪鏌ㄩ弮鈧畷妯兼崲閹存績鏀介柣妯虹仛閺嗏晠鏌涚€ｎ剙浠辨鐐村姍楠炴牗鎷呭ù瀣壕闁挎洖鍊归崐濠氭煢濡警妲奸柟鑺ユ礋濮婃椽宕崟顒€鍋嶉梺鎼炲妼缂嶅﹪寮荤€ｎ喖鐐婇柕濞у懐妲囬梻鍌氬€搁悧濠勭矙閹烘澶愬箣閿旂晫鍘遍柣搴秵閸嬪懎鐣峰畝鍕厵妞ゆ梹鍎抽崢瀛橆殽閻愯尙效闁圭厧缍婇、鏇㈠Χ閸屾矮澹曞┑鐐叉▕娴滄繈鍩涢幋鐘电＜妞ゆ牗绋掔粈鈧繝鈷€鍡楃毢缂佽鲸甯為埀顒婄秵閸嬪嫬霉椤曗偓閺岀喖顢氶崱娆戠槇闂佽鍠撻崹钘夌暦濡ゅ懏鍤冮柍杞扮缁犮儵姊婚崒娆戭槮濠㈢懓锕幃锟犲醇閵夈儳鐛ラ梺鍝勭▉閸欏酣寮崒娑栦簻闁规壋鏅涢埀顒侇殘婢规洘绺介崨濠勫帗闂備焦顑欓崹鐗堢妤ｅ啯鈷戠紒瀣儥閸庢劙鏌熼悷鐗堝枠鐎殿喖顭烽弫鎰板幢濡搫濡抽梻渚€娼х换鍡涘疾濞戙垹鐤鹃梺顒€绉甸埛鎴︽煕濠靛嫬鍔氶弽锟犳⒑缂佹﹩娈樺┑鐐╁亾闂佹悶鍔戠粻鏍极閸愵喖纾兼繛鎴炶壘瀵娊姊虹拠鎻掑毐缂佸弶妞藉鎻掆攽閸澀绗夊┑顔筋焾閸╂牠鍩涢幋鐘冲枑闁绘鐗嗙粭姘舵煥濞戞艾鏋旂紒杈ㄥ浮閸┾偓妞ゆ帊鐒︽刊鎾煕濞戞﹫鏀绘繛鍫滃嵆濮婂宕掑顑藉亾妞嬪孩顐芥慨姗嗗墻閻掔晫鎲歌箛娑樼闁靛繈鍊曢獮銏＄箾閹寸儐鐒芥い锔诲幖閳规垿鎮╃紒妯婚敪濡炪倖鍨甸幊鎰版儉椤忓浂妯勯梺鍝勭灱閸犳牕顫忛懡銈傚亾閻㈡鐒惧┑鈥茬矙濮婃椽骞庨懞銉︽殸闁汇埄鍨辩敮鈥筹耿娓氣偓濮婃椽骞愭惔锝囩暤闂佺粯顨呴敃顏堛€侀弮鍫熷亹缂備焦顭囬崢顏堟⒑缁洖澧叉い銊﹀姍瀵劎鎷犻惈顒€閰ｅ畷鎯邦檪闂婎剦鍓熼弻鐔碱敋閸涱剛鐩庨梺瀹狀嚙濮橈妇绮诲☉銏犵睄闁逞屽墴楠炲啫鈻庨幘绮规嫼濠殿喚鎳撳ú銈夊焵椤掍緡娈滅€规洘鍨块獮姗€鎳滈棃娑樼哎婵犵數濞€濞佳兠洪妸褍濮柍褜鍓熷铏圭矙閹稿孩鎷辩紓浣割儐閸ㄧ敻鍩㈠鍫▌濠殿喖锕ュ浠嬪箖閻戣棄绾ч柟绋垮閻︼綁姊绘担渚敯婵炲懏娲熷畷婵單旈埀顒€宓勯梺鍦濠㈡绮绘繝姘仯闁搞儺浜滈惃娲煥濞戞瑧鐭婇柍瑙勫灴椤㈡瑩寮妶鍕繑闂備胶顭堢换鎴︽晝閵忕姷鏆﹂柟杈剧畱缁犲鎮归崶顏勭毢妞ゆ梹鍔栫换娑欐綇閸撗冨煂闂佺濮ょ划鎾诲极瀹ュ應鏋庨柟閭︿簽缁犳岸姊虹紒妯哄婵☆垰锕畷鏇＄疀濞戞瑥鈧灚绻涢幋鐐茬瑲婵炲懎锕ラ妵鍕閳╁啰顦ㄧ紓浣稿€圭敮鐐哄焵椤掑﹦绉甸柛瀣瀹曪綁宕卞☉娆屾嫼缂傚倷鐒﹁摫闁绘挶鍎甸弻鐔哄枈閸楃偘绨婚梺鐑╂閸樺墽妲愰幘瀛樺闁告繂瀚竟鏇㈡⒑缁嬪灝顒㈠┑鐐诧躬閸ㄩ箖鏁冮崒娑樷偓濠氭煢濡警妲奸柟鑺ユ礀閳规垿鎮欓弶鎴犱户闂佹悶鍔岀紞濠傜暦閿熺姴绠柤鎭掑劤閸橆亝绻濋悽闈涗粶闁诲繑绻堝畷婵嗩潩鏉堚晝锛滈梺缁樏Ο濠囨偂閸忓吋鍙忓┑鐘插€归幆鍫ユ偂閵堝鍋ｉ柛銉ｅ妼缁茶崵绱掗悩铏仢婵﹨娅ｉ幉鎾礋椤掆偓閳ь剚鍔楃槐鎺楁偐瀹曞洤鈷岄梺缁樹緱閸犳顕ラ崟顖氱疀妞ゆ帒鍋嗛崯鍥р攽閻愯埖褰х紒鎻掓健楠炲﹪骞樼€靛壊娲搁梻渚囧墮缁夌敻鍩涢幋锔界厱闁圭偓娼欑徊璇裁瑰鍕畼缂佽鲸甯為幏鐘诲箵閹烘繀绱旈梻浣筋嚃閸犳岸宕楀Ο璁崇箚闁归棿绀侀悡娑㈡煕鐏炵虎娈曢悗姘偢濮婄粯鎷呴挊澹捇鏌ㄥ顓滀簻闁挎棁顕ч悘锔锯偓娈垮枟婵炲﹪骞冮姀銈呯闁兼祴鏅涢獮鍫ユ⒒娴ｈ櫣甯涢柨姘辩棯缂併垹骞楅柡鍛埣閹晫鍠婂Ο杞板濠电偛鐗嗛悘婵嬪几濞戞瑣浜滄い鎾跺Т閸樺鈧鍣崑濠囩嵁濡偐纾兼俊顖濇〃濮规姊绘担钘変汗闁冲嘲鐗撳畷婊冣枎閹惧磭鍔﹀銈嗗笒閸婂憡绂掓潏銊﹀弿濠电姴鎳忛鐘绘煃瑜滈崜娆忥耿鏉堛劍鍙忛柣銏㈩焾杩濋梺鍛婂姦閸犳鎮￠悢鍏肩厵闁惧繒鎳撴禒褔鏌ｉ敐鍥ㄦ毈闁哄瞼鍠栭、娆戠驳鐎ｎ偆鏉归梻浣告贡椤掕尙鎹㈠┑鍥︾箚闁割偅娲栭悙濠囨煃閸濆嫷鍎戦梻鍌ゅ灡缁绘繈鎮介棃娑楀摋闂佽妞挎禍鐐差嚗婵犲洤閿ゆ俊鐐靛劦閸嬫捇鏁冮崒姘跺敹闂侀潧顧€缁叉椽宕戦幘璇茬＜闁绘劘灏欓鍛存⒑閸忛棿鑸柛搴㈠▕瀹曘垽鏌嗗鍡欏幗闁瑰吋鎯岄崹宕囩矓閻㈠憡鐓曢柟鎯ь嚟閹冲嫮绱掗崒娑樻诞闁轰礁鍊垮畷婊嗩槾闁挎稒绮撻幃妤呭礂婢跺﹣澹曢梻浣告啞閸旓箓宕伴弽顓炵闁汇垻鏁哥壕钘壝归敐鍫燁仩閻㈩垱绋撶槐鎺旀嫚閼碱剙顣洪梺浼欑悼閸忔ê鐣锋總绋垮嵆闁绘棃鏀遍悿鍌炴⒒娴ｇ顥忛柣鎾崇墦瀹曟垿宕ㄧ€涙ê浠у銈嗗姀閹冲洭寮ㄦ禒瀣厽婵☆垵娅ｆ禒娑㈡煛閸″繑娅呴柍瑙勫灴閹瑩鍩℃担宄邦棜婵犵數濮烽弫鎼佸磻濮椻偓瀹曠娀鎮╃拠鑼槯闂佺粯顭堢亸娆戠矓閾忓厜鍋撶憴鍕閻㈩垱甯￠崺銉﹀緞婵犲孩鍍甸梺绋跨箺閸嬫劙濡堕锔解拻闁稿本鐟чˇ锕傛煕閻旈攱鍋ユ鐐寸墵椤㈡洟鏁冮埀顒傚瑜版帗鐓犲┑顔藉姇閳ь剚顨嗙粙澶婎吋閸涘倹妫冮弫鎰板川椤撶喐顔夐梻浣侯焾閿曪箓寮繝姘摕闁挎繂顦～鍛存煃閽樺顥滈柡鍛翠憾濮婅櫣绱掑Ο铏诡儌闂佺顑嗛幑鍥ㄤ繆閻㈢绀嬫い鎺嶇閸斿懘姊洪幐搴ｂ槈閻庢凹鍣ｅ畷婵嬵敍閻愮补鎷洪梺鍛婄箓鐎氼厼锕㈡导瀛樼厽闁冲搫锕ら悘鈥城庨崶褝韬鐐寸墬閹峰懘鎳栧┑鍕闁硅尙顭堥埞鎴﹀醇閻曚焦缍楅梻浣虹帛閸旀牜绮婇幘顔肩哗濞寸姴顑嗛悡鍐煏婢跺牆鍔氶柡鍡氫含缁辨帡鎮▎蹇斿闁绘挻娲熼弻锟犲礃閿濆懍澹曢梻浣藉吹閸熷潡寮查悩璇茬畺濞村吋鎯岄弫濠囨煕閵忕媭妲洪柛鐘虫尰缁傚秹骞栨担绋垮敤閻熸粌鏈粩鐔煎即閻愨晜鏂€闂佺粯鍔栧娆撴倶閿斿浜滈煫鍥风导闁垱銇勯姀鈩冾棃鐎规洖銈搁、鏇㈡晲閸℃褰呴梻鍌氬€烽懗鍫曞箠閹惧瓨娅犻柣锝呰嫰閸ㄦ繃銇勯弽顐粶闁绘挻娲熼弻鐔告綇妤ｅ啯顎嶉梺缁樻尰濞茬喖寮婚妸鈺佺睄闁搞儴娉涘▓顓炍旈悩闈涗沪闁挎洏鍨介獮鍐╃鐎ｅ灚鏅┑鐐村灦绾板秹宕氬☉銏♀拺閻犲洠鈧櫕鐏嗙紓渚囧枟閻熲晠濡存担绯曟婵妫欓崓鐢告⒑缂佹ê濮﹂柛鎾村哺瀵娊骞嶉鍓э紳闂佺鏈悷褔宕濆鍡樺弿濠电姴鍋嗛悡鑲┾偓瑙勬磻閸楀啿顕ｉ崐鐕佹闂佹悶鍊栧ú鐔煎蓟閻旇櫣纾奸柕蹇曞У閻忓牆顪冮妶搴′簻闁硅櫕锕㈠璇差吋婢跺鍙嗗銈嗙墬閻喗绔熼弴銏♀拻濞达絽鎽滅粔鐑樸亜閵夛附灏甸柛鎺撳浮椤㈡稑顭ㄩ崟顐㈢哎婵犵數鍋為崹鍫曟偡閿斿墽绀婇柛銉墯閻撴洟鏌熼悙顒夋當闁哥噥鍋婇幃锟犲磼閻愮补鎷绘繛杈剧导鐠€锕傚绩閻楀牄浜滈柡鍥╁枔閻矂鏌熼獮鍨仼闁宠鍨垮畷鍗炩枎閹邦収鍟庡┑锛勫亼閸婃牠鎮у鍫濈；闁绘劕鎼壕褰掓煟閹达絽袚闁稿﹦鏁诲濠氬醇閻旇　濮囬梺瑙勫絻閹诧繝濡甸崟顖氱睄闁逞屽墮鐓ら柣鏃傚帶閽冪喖鏌ㄥ┑鍡╂Ч闁稿鍔欓弻娑樷枎韫囷絾笑閻庡湱顭堥悥鐓庮潖濞差亜宸濆┑鐘辫兌缁讳線姊洪幖鐐插鐎规洦鍓熼崺銏ゅ箻鐎垫悂妾梺鍛婄☉閿曪箓宕㈡禒瀣厵闁稿繗鍋愰弳姗€鏌涙繛鍨偓鏇⑩€﹂崶顒€绠涙い鎾跺Х椤旀洟姊洪崨濠勬噧妞わ缚绮欓幃鐐寸鐎ｎ偆鍘遍梺鍦劋閹稿摜绮幒妤佺厽闁挎繂妫涚粻鐐碘偓瑙勬礈閸犳牠銆侀弴銏犖ч柛娑卞幘閸濇鈹戦悩鍨毄濠殿喕鍗冲畷褰掓偂鎼存ɑ鐏冨┑鐐村灍閹冲洭鍩€椤掑﹦鐣垫い銏☆殜閸┾偓妞ゆ帒瀚ч埀顒婄畵瀹曞爼顢楅埀顒勬偂濞戙垺鐓曟繛鎴濆船閺嬨倝鏌涘Ο鍝勮埞闁宠鍨块幃娆撳矗婢舵ɑ锛侀梻浣告啞濡垹绮婚幘璇茬畺闁绘劕顕々鐑芥倵閿濆骸浜為柛妯圭矙濮婅櫣绱掑Ο鑽ゅ弳闂佺濮ょ划搴ｅ垝婵犳艾绠荤紓浣诡焽閸樻捇鏌ｉ悢鍝ユ噧閻庢凹鍓熼幃姗€鏁傜粵瀣啍闂佺粯鍔橀婊堢叕椤掑嫭鐓涢悘鐐插⒔閳洜绱掔紒妯碱灱妞わ附鐓￠弻鐔煎礃閸欏宕冲┑鐐叉閸ㄨ姤淇婇崼鏇炶Е闁靛牆鎳愮粔娲煙椤旇娅呮い鏂跨箻椤㈡瑩鎮℃惔鈽嗘闂傚倸鍊烽悞锕傛儑瑜版帒纾归柕鍫濐槸缁愭淇婇妶鍛櫣濡楀懘姊洪崨濠冨闁搞劋鍗冲畷姗€鍩€椤掆偓椤啴濡堕崱妤€袝濠电姭鎳囬崑鎾斥攽閻愯尙鐒惧ù婊庝簻椤繘鎼归崷顓犵厯濠电偛妫欓崕鎶藉礈娴煎瓨鈷戠紒瀣皡瀹搞儲绻濋埀顒勬焼瀹ュ懐顔夐梺闈涚箳婵厼危閸儲鐓忛煫鍥ㄦ礀鍟稿銈嗘尰濡炶棄顫忛搹鍦＜婵☆垵娅ｆ禒鏉戔攽閻愰鍤嬬紒鎻掔仢閳诲酣濮€閵堝棗浠洪梺鍛婄☉鑹岄柟鐤缁辨捇宕掑▎鎴濆闁藉啴浜堕弻锝夊箻閸楃偛濮曟繛锝呮搐閿曨亪銆侀弴銏℃櫜闁搞儮鏅濋弶鑺ヤ繆閵堝洤啸闁稿鐩畷顖涘閺夋垹鐤呴梺鍦檸閸犳牜绮堢€ｎ偁浜滈柟鍝勬娴滄儳顪冮妶搴′壕缂佺粯绻傞～蹇撁洪鍛画闂佸搫顦扮€笛傜昂闂傚倷鐒﹀鍧楀储婵傚憡鍋嬮柟鎯х－閺嗭附绻濋棃娑卞剰鐎瑰憡绻堥幃妤€鈽夊▍杈ㄥ哺楠炲繘鎼归崷顓狅紳婵炶揪绲芥竟濠囧磿韫囨梻绠剧痪顓㈩棑缁♀偓濡炪們鍨洪幐姝岀亙闂佸憡鍔︽禍鐐烘晬濠婂懐纾介柛灞剧懅閸斿秹鏌ㄩ弴銊ヤ喊闁硅櫕鎸鹃幑鍕Ω閵忕姳澹曞┑鐐茬墕閻忔繈寮稿☉娆嶄簻妞ゆ挾濮撮崢瀵糕偓娈垮櫘閸嬪﹪鐛崶顒€绾ч柛褎顨呴弫褰掓⒒娓氣偓濞佳呮崲閸儱鍨傞柛婵嗗閻斿棝鏌熸潏楣冩闁抽攱甯掗妴鎺戭潩閿濆懍澹曟繝鐢靛仒閸栫娀宕堕妸锔界彨闂傚鍋勫ú锔剧矙閹存繍鍟呮繝闈涙储娴滄粓鏌￠崘銊モ偓濠氬箺閸岀偞鐓曢柣鏃堫棑閻掑憡鎱ㄦ繝鍌ょ吋鐎规洘甯掗～婵嬵敄閽樺澹曟俊鐐差儏濞寸兘鎯岄崱妞尖偓鎺戭潩閿濆懍澹曟俊銈囧Х閸嬬偤鎮ч悩姹団偓渚€寮撮姀鈩冩珖闂侀€炲苯澧伴柍褜鍓氶懝楣兯囨导鏉懳﹂柛鏇ㄥ灠缁犳娊鏌熺€涙绠ュù鐘荤畺濮婅櫣绮欓崸妤娾偓妤呮倵濞戞帗娅婂┑锛勬暬瀹曠喖顢涘顒€鏁ゆ俊鐐€栭崝锕€顭块埀顒傜磼椤旇偐鍩ｆ慨濠冩そ瀹曨偊宕熼棃娑樺缂傚倷娴囬崺鏍х暆缁嬫鍤曞┑鐘崇閸嬪嫰鏌涜箛鏇炲付濞存粓浜跺娲礈閹绘帊绨介梺鍝ュУ閹瑰洤鐣峰▎鎾存櫖闁告洦鍘鹃敍婵囩箾鏉堝墽绋荤憸鏉垮暞缁傚秵銈ｉ崘鈺冨幗闁瑰吋鎯岄崹宕囩矓閻㈠憡鐓曢悗锝傛櫇閸斿秶绱掗崒姘毙㈡い顓滃姂瀹曞ジ鎮㈤崫鍕闂傚倷鑳堕、濠囷綖婢舵劕绀夐柡宥庡亝閸忔粌螖閿濆懎鏆欓柣銈庡櫍閺岀喖姊荤€电濡介梺鎶芥敱閸ㄥ潡寮诲☉妯锋婵妫涢崣姘箾閹惧顣查柣鈺婂灦瀵鈽夐姀鐘栤晠鏌曟繝蹇擃洭闁靛棙鍔曢—鍐Χ鎼粹€茬盎缂備胶绮敮鐐参ｉ幇鏉跨闁瑰啿纾崰鎾诲箯閻樺樊鍟呮い鏃傛嚀娴滈箖鏌熼幆褍顣崇痪鎹愭闇夐柨婵嗘噺鐠愶繝鏌嶉挊澶樻Ч闁靛洤瀚伴獮瀣攽閸パ勵仩闂備礁纾划顖炲箲閸ヮ剛宓侀柛銉墯閸嬪鏌涢锝囶暡閻庢艾銈稿缁樻媴閸涘﹤鏆堢紓浣告惈濞尖€崇暦閺囩喐缍囬柕濞у啠鍙炲┑鐘殿暜缁辨洟宕戦幋锕€纾归柟杈剧畱缁€澶屸偓鍏夊亾闁告洦鍓氬▍鍥ь渻閵堝懐绠伴柟鍐茬Ф閹广垽宕卞☉娆戝幍缂傚倷闄嶉崹褰掑几濞戞氨纾奸柍褜鍓熷畷姗€鍩炴径鍝ョ泿闂備礁鎼崯顐﹀磹閸濄儲鏆滈柛鎾茶兌绾惧ジ鏌熼柇锕€骞樻繛鎻掔摠閹便劍绻濋崘鈹夸虎閻庤娲﹂崑濠傜暦閻旂厧鍨傛い鎰癁閸ャ劉鎷洪梺纭呭亹閸嬫稒淇婇懖鈺冪＝鐎广儱鎷戝銉╂煟閿濆洤鍘撮柡浣瑰姈瀵板嫭绻濋崟顐⑿曞┑锛勫亼閸婃牕顔忔繝姘；闁瑰墽绮悡鍐偡濞嗗繐顏╅柣蹇旀尦閺岀喖顢欑憴鍕彋濡炪們鍨洪悷鈺呭箠閺嶎厼鐓涢柍褜鍓涘Σ鎰潨閳ь剙顫忕紒妯诲闁惧繐绠嶉埀顒€锕弻锟犲川椤斿墽鐓夐梺璇″暙閸ャ劌浜归梺鑲┾拡閸撴艾鈻撻幆褉鏀介柣妯肩帛濞懷勩亜閹存繃鍤囩€规洩绻濋獮搴ㄦ嚍閵壯冨箺婵犵妲呴崹浼村箹椤愶箑绠栧ù锝堟绾惧吋淇婇妶鍌氫壕濡炪倧绠撳褔锝炶箛娑欐優閻熸瑥瀚弸鍌炴⒑閸涘﹥澶勯柛瀣閹便劑宕ㄦ繝鍕槇濠电偛鐗嗛悘婵嬪几閺冨牊鐓曞┑鐘插暟缁犵偞顨ラ悙鎻掓殻闁搞劑绠栧顒勫Ψ閿旈敮鍋撴繝姘拺閻熸瑥瀚崝銈嗐亜閺囥劌寮€规洏鍨藉Λ鍐ㄢ槈鏉堛劌鐦滈梻渚€娼ч悧鍡椢涘☉娆愭珷妞ゅ繐鎳嶇换鍡樸亜閹板墎绉垫繛鍫熺矒閺岀喎鐣烽崶褎鐏堝銈冨灪缁嬫垿锝炲┑瀣櫜闁糕剝鐟ょ花鎾⒒閸屾瑧顦﹀鐟帮躬瀹曟垿宕ㄩ鐓庢惈椤粓鍩€椤掆偓閻ｇ兘骞嬮敃鈧悞娲煕閹板吀绨介柣锕€鐗婄换婵嬫偨闂堟刀銏ゆ煕婵犲啯鍊愭い銏℃椤㈡棃宕卞▎鎴床闂佽崵濮撮幖顐﹀箹椤愩倗妫憸宥堝絹闂佹悶鍎滃鍫濇儓婵＄偑鍊戦崹鍝劽洪悢鐓庢瀬闁圭増婢橀悙濠囨煃閸濆嫬鏆炴繛鍫㈠帶閳规垿鏁嶉崟顐℃澀闂佺顭堥崐婵嗙暦閹达箑绀嬫い鎾跺枎鎼村﹪姊洪崷顓炲妺婵﹤缍婇敐鐐哄即閵忥紕鍘甸梺缁樺灦閿氭繛鍫ョ畺閺岋綁寮崒姘闁诲孩纰嶅銊╁焵椤掑倹鍤€濠㈢懓锕畷浼村箳濡も偓绾惧鏌熼幑鎰靛殭缂佺姴顭烽弻娑㈠箻閼艰泛鍘￠梺鎸庣⊕缁诲啰鎹㈠☉娆愮秶闁告挆鍐ㄧ厒婵犵數濮崑鎾绘⒑椤掆偓缁夋挳鎮￠垾鎰佺唵閻犺桨璀﹂崕宥吤瑰鍕煉闁哄瞼鍠撻埀顒佺⊕椤洨绮婚弽顓熺厱闁挎繂鎳愮粔娲煛鐏炵晫肖缂佽鲸甯掕灒閻犲洩灏欓敍鎾翠繆閵堝洤啸闁稿绋戠叅妞ゆ挶鍨圭粻鏍喐閺傝法鏆﹂柣鎾冲瘨濞尖晜銇勯幘璺哄壉濞村吋鐗犲濠氬磼濮橆兘鍋撻悜鑺ュ殑闁割偅娲忛埀顑跨劍缁绘繈宕惰閿涙盯姊洪崷顓烆暭婵犮垺顭囨竟鏇犵磼濡偐顔曢梺鐟邦嚟閸嬬喖骞婃担铏圭＜閻犲洤寮堕ˉ銏ゆ煛鐏炶鈧洟婀侀柣搴秵閸嬪懎顭块幒妤佲拺缂佸顑欓崕鎰版煙閹间胶鐣烘鐐差樀楠炴﹢顢欓懖鈺婃Ч婵＄偑鍊栧濠氬磻閹炬番浜滈柨鏃囶潐濞呭﹥鎱ㄦ繝鍐┿仢鐎规洏鍔嶇换婵嬪礃閵娾晝鈧櫣绱撻崒娆愮グ妞ゆ泦鍥ㄥ亱闁规崘宕靛畵渚€鏌涢幇鈺佸闁绘棁妗ㄩ悞濠囨煛瀹擃喖鍊搁ˉ姘舵⒒娴ｇ懓顕滅紒璇插€归〃銉╁箹娴ｇ鍤戦梺缁樻煥閸氬鎮￠崘顔解拺闁割煈鍣崕蹇涙煟韫囨梹灏﹂柡宀嬬磿娴狅箓宕滆濡插牓姊虹€圭姵顥夋い锔诲灦閿濈偛顭ㄩ崼婵嬪敹濠电娀娼ч幊鎰版儗濡や胶绡€闁汇垽娼ф牎濡炪倖姊归悧鐘茬暦閹剁瓔鏁嶆繝濠傛噸缁楀姊虹憴鍕妞ゆ泦鍥ㄥ珔闁绘柨鍚嬮悡銉︾節闂堟稒锛嶆俊鎻掓憸缁辨帡鎮╅崫鍕優闂侀€炲苯澧叉い顐㈩槸鐓ら柡宥庣亹濞差亜围濠㈣泛锕﹂崝鐢告⒑濮瑰洤鐏╅柟璇х節瀹曟劙鎮介崨濠備画濠电偛妫楃换鎰邦敂椤忓棛纾奸柍褜鍓熷畷濂稿Ψ閿旀儳骞愬┑鐐舵彧缁插潡鎮洪弮鍫濆惞婵炲棙鍔戞禍婊堟煛閸ユ湹绨界紒澶樺枟椤ㄣ儵鎮欐潏鎹愨偓鎸庛亜閵忥紕鎳呴柛鐘诧攻濞煎繘濡歌琚╅梻鍌氬€搁崐鐑芥倿閿旈敮鍋撶粭娑樻噽閻瑩鏌熺€电袥闁稿鎸搁～婵嬫偂鎼粹檧鎷梻浣虹帛娓氭宕伴弽顓ф晣濠靛倻顭堥悙濠囨煃閸濆嫬鏋︾紒杈ㄥ▕濮婄粯鎷呮笟顖滃姼闂佸搫鐗滈崜鐔煎箠濠靛洢鍋呴柛鎰╁妿閸旓箑顪冮妶鍡楃瑨闁稿﹥鎮傚畷銏⑩偓娑櫳戦崣蹇撯攽閻樺弶鍣烘い銉ヮ槹閵囧嫰骞橀崘鍙夊€悗鍨緲鐎氼厾鎹㈠┑瀣＜婵犙勫劤娴滅偓銇勯幘鍗炵仾闁稿鍓濈换婵囩節閸屾稑娅ｅ銈忕到閵堟悂骞冩禒瀣垫晬婵炴垶蓱鐠囩偤鎮楃憴鍕闁荤啿鏅犻獮鍐煛娴ｇ儤娈鹃梺鎼炲劗閺呪晠宕惔銊︹拻濞达絿鍎ら崵鈧梺瀹︽澘濮傞柟顔惧厴婵＄兘鍩￠崒姘ｅ亾閼哥偣浜滈煫鍥ㄦ尵婢ф盯鏌ｉ幘璺烘灈闁哄瞼鍠栭獮鎴﹀箛椤撶姰鈧劙姊洪崫鍕靛剱闁烩晩鍨跺濠氭晲婢跺﹦顔撻梺鍛婂姂閸斿宕版繝鍥ㄥ€甸悷娆忓缁€鈧梺缁樼墪閸氬绌辨繝鍥х濞达綀顫夊▍鍡涙⒑鐠団€崇€婚柛鎰ㄦ櫈缁躲垽姊婚崒姘偓鎼佸磹妞嬪海鐭嗗ù锝呮惈椤ユ碍銇勯幘璺盒㈤柛銊︾箖閵囧嫰寮介…鎴濇濠电偛妯婃禍婵嬪磻閸曨垱鐓熼柟鎹愭珪閸炲鏌熼懞銉︾婵﹥妞介幃娆撴寠婢跺﹤顫撶紓浣稿⒔閾忓酣宕ｉ崘顭戝殨闁规儼妫勯獮銏＄箾閹寸偟鎳呴柛妯绘崌閹嘲顭ㄩ崟顓犵厜閻庤娲樼划鎾诲箖閵忊槅妲归幖娣灪椤旀洖鈹戦悙瀛樼稇闁告艾顑呴…鍥р枎閹寸姳绗夊┑鐐村灟閸ㄦ椽鎮￠悢闀愮箚闁靛牆鍊告禍楣冩⒑缂佹﹩娈旈柨鏇樺€濋崺銏狀吋婢跺﹤鍞ㄥ銈嗘尵閸熷潡骞忓ú顏呭仭婵犲﹤鎳庨。濂告偨椤栨稑绗氱紒鍌氱У鐎佃偐鈧稒顭囬崢鍗炩攽閳藉棗鐏犻柣蹇旂箚椤ｅ潡姊绘担鍛婂暈閻㈩垱甯￠弫鍐敂閸垹绁﹀┑顔姐仜閸嬫挻銇勯姀锛勬噰闁诡喖澧芥禒锕傛寠婢跺瞼鏉藉┑鐘垫暩婵兘寮崨濠勭闁逞屽墯缁绘稒鎷呴崘鎻掓偐婵炴垶顭傞弮鍫濇そ濞达綀顫夊▍鍡涙⒒娴ｇ鏆遍柟纰卞亰瀹曟劙鎳滈悽娈挎锤濠电姴锕ょ€氥劍绂嶅鍫熺厵闁告繂瀚ˉ婊兠瑰鍕姢妞ゎ亜鍟存俊鎯扮疀閹垮啯鍠樺┑鐘媰閸曞灚鐣肩紓渚囧枟绾板秴顭囪箛娑樜╃憸蹇涙儊閸儲鈷戦柟鑲╁仜閸旀﹢鏌涢弬璺ㄧ劯闁糕斁鍋撳銈嗗笒鐎氼參寮柆宥嗙厪闁搞儜鍐句紓缂備胶濮甸惄顖炵嵁濮椻偓楠炲洦鎷呴柨瀣垫綗闂傚倸鍊烽懗鍫曗€﹂崼銉晞闁糕剝绋戠粻鏌ユ煕閵夘喖澧扮€规挷绶氶幃妤呮晲鎼粹剝鐏嶉梺鍝勬噺缁诲牓寮诲鍫闂佸憡鎸荤粙鎺旂博閻旂厧鍗抽柕蹇曞█閺佹粌鈹戞幊閸婃捇鎳楅崼鏇炲偍闁归棿鐒﹂悡鐔肩叓閸ャ劍绀€濞寸姭鏅滈妵鍕即閸℃鎼愮紒鈧径瀣弿婵☆垰鐏濋悡鎰版煟閹惧瓨绀嬮柡灞炬礃缁绘盯宕归鐓庮潛闂備線鈧偛鑻晶顔界箾鐏忔牑鍋撻幇浣告闁荤姴娲︾粊鏉懳ｉ崼銉︾厓闁搞劍绋掗弶褰掓煕鐎ｎ偅宕岄柡浣稿暣瀹曟帒顫濇鏍ф倛濠电姷鏁告繛鈧繛浣冲厾娲Ω閵婏絼姹楀銈嗙墬缁嬫挾寮ч埀?*/}
                      {holiday && <span className="text-[10px] truncate text-[#FF7D7D] bg-[#FFF0F0] px-1.5 py-[3px] rounded w-11/12 text-center mb-[3px]">{holiday}</span>}

                      {/* 闂傚倸鍊搁崐鎼佸磹閹间礁纾归柟闂寸绾惧綊鏌熼梻瀵割槮缁炬儳缍婇弻鐔兼⒒鐎靛壊妲紒鐐劤缂嶅﹪寮婚悢鍏尖拻閻庨潧澹婂Σ顔剧磼閻愵剙鍔ょ紓宥咃躬瀵鎮㈤崗灏栨嫽闁诲酣娼ф竟濠偽ｉ鍓х＜闁绘劦鍓欓崝銈嗙節閳ь剟鏌嗗鍛姦濡炪倖甯掗崐褰掑吹閳ь剟鏌ｆ惔銏犲毈闁告瑥鍟悾宄扮暦閸パ屾闁诲函绲婚崝瀣уΔ鍛拺闁革富鍘奸崝瀣煕閵娿儳绉虹€规洘鍔欓幃娆忣啅椤旇棄鐦滈梻渚€娼ч悧鍡椢涘Δ鍐當闁圭儤鎸舵禍婊堟煥閺傝法浠㈢€规挸妫涢埀顒侇問閸犳鎮￠敓鐘偓渚€寮崼婵嬪敹闂佺粯妫佸〒褰掓偨缂佹绡€闁汇垽娼у瓭闂佹寧娲忛崐婵嗙暦椤栫偛绠绘い鏃囧亹閻撴垿姊洪崨濠冨闁搞劑浜堕幃陇绠涘☉娆戝幈闂佹枼鏅涢崰姘枔閺冨牊鐓涢柛鈽嗗幘閸掍即鏌嶇憴鍕伌闁轰礁绉瑰畷鐔碱敃閵忕姷顓洪梻鍌欒兌绾爼寮笟鈧畷婊冣攽鐎ｎ亞顔嗛梺鍛婁緱閸犳岸鎮风憴鍕╀簻闁哄秲鍔庨。鍙夌箾閸涱厾孝闁宠鍨块幃鈺呭垂椤愶絾鐦庨梻浣侯焾椤戝洦绻涢埀顒侇殽閻愬瓨宕屾い銏℃瀹曞崬螖閸愵亞鎽岄梻鍌欒兌椤宕熼崹顐ゆ殽缂傚倷鑳舵慨閿嬬箾閳ь剟鏌″畝鈧崰鏍嵁閹达箑绠涢梻鍫熺⊕椤斿嫰姊绘担铏瑰笡閻㈩垱甯￠幃妯侯潩鐠轰綍锕傛煕閺囥劌鐏犵紒鐘冲▕閺岀喓鈧稒顭囩粻鏍ㄧ箾閸偄寮慨濠呮缁辨帒螣鐠囨煡鐎洪梻浣告啞濮婂綊鎮烽埡渚囧殨濠电姵纰嶉崑鍕煕濠靛嫬鍔ら柟铏箞濮婃椽宕滈懠顒€甯ラ梺鍝ュУ閻楃娀鍨鹃弽顓為唶婵犲灚鍔栫€靛矂姊洪棃娑氬濡ょ姴鎲＄粋宥呪攽閸垻锛滃銈嗘婵倗浜搁銏＄厽闁挎繂娲ら崢瀵糕偓瑙勬穿缁绘繈骞冨▎蹇ｅ悑闁糕剝锕╁Λ鍐⒑缁洘鏉归柛瀣尭椤啴濡堕崱妤冪懆闁诲孩鍑归崜鐔煎箖閿熺姴鍗抽柕蹇ョ磿閸樼敻姊虹紒妯虹仸闁挎洍鏅涢埢鎾诲即閵忥紕鍘撻梻浣哥仢椤戝懘鎮橀埡鍐＜閺夊牄鍔嶇亸浼存煙瀹勭増鍤囬柟铏墵閸╁嫰宕橀妸褌绱濋梻浣筋嚃閸ｎ垳鎹㈠┑鍥︾箚闁绘垼濮ら弲婊堟偣閹帒濡块柣锝囧亾娣囧﹪鎮欓鍕ㄥ亾閺嶎厼绀夌憸蹇擃嚗婵犲洤閿ゆ俊銈傚亾缂佺姷濞€閺屾盯濡烽鎯у弗濠电偛鐗呯划娆撳蓟閿濆绠涙い鏍ㄦ皑濮ｃ垺绻濋埛鈧鍥╂殸闂佸疇顫夐崹鍧楀春閸曨垰绀冮柍杞拌閸嬫捇骞囬鑺ユ杸闂佹寧绋戠€氼剟宕㈢€涙ǜ浜滈柕蹇ョ磿閹冲洭鏌熺粙鍖℃敾鐎垫澘瀚禒锕傚箯濡娴慨濠傤煼瀹曟帒鈻庨幇顔哄仒闁诲氦顫夊ú鏍倶濮樿泛绠為柕濞炬櫅缁狙囨煙閻愯棄濡芥俊鐐扮矙瀹曟椽鍩勯崘顏嗘嚌闂佹悶鍎滈崟闈涙偑闂傚倸鍊峰ù鍥綖婢舵劕纾块柟鍓佺摂閺佸銇勯幘鍗炵仾闁稿鍠栭弻娑㈩敃閿濆棛顦ㄩ梺缁樻尰閻╊垶寮诲☉銏犖ㄩ柕蹇婂墲閻濇棃姊洪崫鍕靛剰缂佸澧庡Σ鎰板箳閺冣偓鐎氭岸鏌涘▎蹇ｆ▓婵☆偓绠撳娲传閸曨剚鎷卞┑鐐跺皺閸犲酣鎮鹃悜鑺ュ亗閹煎瓨蓱閺傗偓闂備焦鎮堕崕顖炲礉瀹ュ纾归柣鎴ｅГ閳锋垿鏌涘┑鍕姎闁哄鍨块弻鐔碱敊閻撳簶鍋撻幖渚婄稏闊洦绋掗幆鐐烘煕閿旇骞橀柣鎾存尭閳规垿鎮欓崣澶樻！闂佺瀛╂繛濠傜暦濠婂牊鐒肩€广儱妫岄幏娲⒑缂佹ê鐏嶉柡鍛矊閳诲秹骞樼紒妯煎幈闂侀潧顭堥崝宥囨兜閻愵兙浜滈柡鍥朵簽缁夘喗銇勯姀鈩冪闁轰礁鍟撮崺鈧い鎺戝€婚惌鍡涙煕閹般劍鏉哄ù婊勭矒閺岋繝宕掑☉姗嗗殝濡炪値鍋勭粔褰掑蓟閺囩喓绠鹃柣鎰靛墯閻濇洟姊虹紒妯诲碍闁哥喐娼欓锝夊醇閺囩喎鈧兘鏌℃径瀣劸闁逞屽墯缁捇寮诲☉婊呯杸闁规儳澧庨崝顖炴⒑閸濆嫮鐒跨紓宥勭窔瀵偊骞囬鐐电獮閻庡厜鍋撻柍褜鍓熷鎶筋敃閳垛晜鏂€濡炪倖姊婚妴瀣绩缂佹ü绻嗛柣鎰煐椤ュ鏌ｉ敐鍥у幋妞ゃ垺娲熼弫鍐焵椤掑倻鐭嗛悗锝庡亖娴滄粓鏌熼弶鍨暢缂佸绮妵鍕棘閸噮浼冨┑顔硷功缁垶骞忛崨瀛樻優闁荤喐澹嗛鍏间繆閻愵亜鈧垿宕濆畝鍕疇閹兼番鍊楁禍杈ㄧ節閻㈤潧鈻堟繛浣冲浂鏁勯柛鈩冪☉閻ら箖鏌＄仦璇插姕闁绘挾鍠栭弻鐔兼焽閿曗偓婢ь垶鏌熼姘卞ⅱ闁逞屽墰閹虫捇骞夐敍鍕床闁割偁鍎辩粻鏍ㄤ繆閵堝倸浜鹃梺瀹犳椤︻垶鍩㈡惔鈭ョ喖鎮℃惔鈱掋劑姊婚崒娆戭槮闁圭寽銈嗘噷闂備礁婀遍幊鎾趁洪妶澶涚稏闊洦鎷嬪ú顏嶆晜闁告粈鐒﹂ˉ鍫熺節閻㈤潧浠﹂柛銊ュ悑閵囨柨顫㈢仦瑙ｅ亾閹绢喗鈷掗柛灞剧懆閸忓本銇勯鐐靛ⅵ闁哄苯锕弫鎰板幢濞嗘ɑ閿ら梺鑽ゅЬ濡椼劎鎷冮敃鍌氬惞闁哄洢鍨洪悡娆撴煙椤栨粌顣兼い銉ヮ槺閻ヮ亪顢樺☉妯瑰闂傚倸鍊峰ù鍥敋瑜忛幑銏犖旈崪浣规櫔閻熸粌绻掑Σ鎰版倷鐎靛摜鐦堥梺鎼炲劀閸涱垱姣囬梻鍌欑劍閺嬪ジ寮插☉銏犵柈妞ゆ牜鍋涚壕鍧楁煟閺傚灝鎮戦柣鎾冲暣閺岋箑螣娓氼垱效濡炪們鍎茬划宀勫煘閹达附鏅搁柣娆屽亾婵☆偅鍨圭槐鎺撴綇閵婏箑纾抽悗瑙勬礃鐢帡鍩㈡惔銊ョ闁瑰瓨绻傞懙鎰磽閸屾艾鈧娆㈤敓鐘查棷妞ゆ洍鍋撶€规洖缍婇獮搴ㄦ寠婢跺矈鍞归梻渚€娼х换鍫ュ磹閺囥垺鐓侀柛銉墯閻撳繐顭跨捄铏瑰闁告柣鍊濋弻锝夋晲閸パ冨缂備胶绮粙鎾诲焵椤掑倹鏆╂い顓炵墕閻☆厽淇婇悙顏勨偓鏍垂闂堟党娑樷攽婵犲喛绱撻梻鍌欑婢瑰﹪宕戦崱娑樼獥闁规儳澧庢稉宥呂旈敐鍛殲闁绘挻鐟╅幃妤呮偨濞堣法鍔搁梺鍛婃崄妞村摜鎹㈠☉銏犻唶闁绘洖鍊介埀顒€娼￠弻鈥崇暆閳ь剟宕伴幘璇茬疅闁圭虎鍠栫粈瀣亜閹烘垵浜炴俊鍙夊缁辨捇宕掑▎鎺戝帯缂備緡鍣崹鎶藉箲閵忋倕绀嬫い鏍ㄦ皑閻涖儲绻濋悽闈浶㈠ù纭风秮閹垻鎷嬮懗顖涱仩缂佽鲸甯掕灒闁兼祴鏁╄濮婂宕掑顑藉亾閻戣姤鍤勯柛顐ｆ磵閳ь剨绠撳畷濂稿Ψ椤旇姤娅堥梻浣告啞缁嬫帒顭囧▎鎴犱笉闁绘娅曢崣蹇斾繆閻愰鍤欏ù婊勫劤铻栭柣姗€娼ф禒婊堟煕閻斿憡灏︽鐐插暙椤劑宕奸悢椋庢濠电姰鍨煎▔娑㈡嚐椤栫偟宓侀柟閭﹀厴閺€浠嬫煟閹邦垰鐓愮憸鎶婂懐纾奸柟缁樺笚閸嬨儳鈧娲樺ú鐔镐繆閸洖宸濇い蹇撴噽娴滄牠姊绘担绛嬪殐闁搞劌閰ｉ崺鈧い鎺戝缂佲晛霉閻樺樊鍎愰柣鎾跺枑娣囧﹪顢涘┑鍡曟睏闁汇埄鍨辩粙鎺旀崲濞戙垹绠犵€瑰嫮澧楁径鍕煟閹惧娲撮柟顔斤耿閹瑩宕归锝囧涧濠电姭鎷冨鍜佹喘闂侀€炲苯澧い鏃€鐗犲畷鎶筋敋閳ь剙鐣烽幎鑺ユ櫜闁告侗鍨卞▓楣冩⒑缂佹ɑ灏紒銊ョ埣瀵劍绂掔€ｎ偆鍘遍梺鏂ユ櫅閸熶即骞婇崨顖楀亾鐟欏嫭绀€闁圭⒈鍋婇崺鐐哄箣閿旇姤娅栭梺鍛婃处閸嬪倿寮堕銏♀拺缂佸灏呴弨濠氭煟濡ゅ啫孝闁伙絽鍢查埞鎴﹀窗椤旇姤顥堢€规洏鍔戦、姗€鎮╅棃娑氬€為梻鍌欒兌閹虫捇宕ョ€ｎ喗鍋╂い蹇撶墕閸ㄥ倸鈹戦悩鍐叉惛闁逞屽墮閹虫﹢鐛幘璇茬闁靛闄勯ˉ鍫ユ煛娴ｇ懓濮嶇€规洏鍔戦、姗€鎮㈤崜鎻掓暭闂傚倸鍊烽懗鍓佸垝椤栫偛绠伴悹鍥梿閸濆嫀鐔煎礂閻撳骸绨ユ繝鐢靛仦閸垶宕归崷顓犱笉闁挎繂顦伴悡鐔兼煙闁箑澧板ù鐘崇洴閺屾盯鏁愭惔鈥崇缂備浇椴搁幑鍥х暦閹烘埈娼╂慨锝嗙懕缂嶄線寮诲☉銏犖╅柕澶涚畱娴犳挳鎮楀▓鍨灈妞ゎ厾鍏樺顐﹀礃椤旇偐锛滃┑顔斤耿绾危閻楀牅绻嗛柣鎰典簻閳ь剚娲滈幑銏ゅ箛椤旂懓浜炬慨妯煎帶瀵噣鏌熼鏂よ€跨€规洖銈告俊鐑芥晜鐟欏嫬顏归梻鍌欑閹诧紕鎹㈤崒婧惧亾濮樼厧骞栭柨鏇樺灲閹囧醇閵忋埄鍟庨梻浣告啞閻熴儵藟閵忋値鏁傞柛顐亝閺咁亪姊洪棃娑辨Т闁哄懏绋撶划鍫⑩偓锝庡亖娴滄粓鏌熼柇锕€鏋涢柡瀣灦閵囧嫰顢曢姀鈶裤垽鏌嶇憴鍕伌妞ゃ垺鐟х划鐢碘偓锝庡墮婵厧鈹戦敍鍕粶妞ゆ洦鍙冮垾锕傚醇閵夈儳鍘洪梺瑙勫礃椤曆呯不閻熸噴褰掓晲閸涱厼杈呴梺褰掝棑缁垳鎹㈠☉銏犵闁哄鍨归崝浼存⒑缁嬫鍎愰柟鐟版喘瀵顓奸崼顐ｎ€囬梻浣告啞閹稿鎯勯姘辨殾闁瑰瓨绺惧Σ鍫ユ煏韫囧ň鍋撻搹顐悈濠碉紕鍋戦崐鏍偋濡ゅ啰鐭欓柟鐑樺灍閺嬪秹鏌ｅΟ娆炬⒖鐟滅増甯楅崑鍌炲箹鏉堝墽绋婚柟鎻掋偢濮婅櫣绱掑Ο璇查瀺缂備礁顑嗛崹鍨耿娓氣偓濮婃椽骞愭惔锝囩暤闂佺懓鍟块柊锝堟＂闂婎偄娲︾粙鎺楁偂閻斿吋鐓欓柛鎾楀嫬娈屾繛瀛樼矊缂嶅﹪寮诲鍫闂佸憡鎸诲畝鎼併€佸▎鎾冲唨妞ゆ挾鍋熼悰銉╂⒑閸濆嫮鈻夐柛妯绘倐閸┾偓妞ゆ帒锕﹂悾鐢告煛鐏炶濡块柍褜鍓ㄧ徊娲疾濠靛牏涓嶆慨妯垮煐閳锋垹鎲搁悧鍫濈瑲闁挎稓鍠撶槐鎺楀焵椤掍焦濯撮柛娑橈攻濞堜即姊婚崒姘偓椋庢濮橆剦鐒界憸蹇涘箲閵忋倕骞㈡繛鎴烆焽椤︻厼鈹戦悩缁樻锭妞ゆ垵鎳愰惀顏囶樄闁哄瞼鍠栧鑽も偓鐢殿焾婵′粙姊洪幎鑺ユ暠閻㈩垱甯″﹢渚€姊洪幐搴ｇ畵闁绘锕、鏃堟偐缂佹鍘梺绯曞墲椤ㄦ劙鐓鍕厸閻忕偛澧藉ú瀛橆殽閻愭惌鐒介柍褜鍓熷褔骞楀鍫熷仼闁惧繐婀辩壕钘壝归敐鍫殐婵炲牊锕㈤弻娑㈡偐閸欏鏀梺璇茬箰閸熸潙顫忓ú顏勫窛濠电姳鑳剁换渚€姊洪崨濠忚€跨紒鐘崇墪閻ｅ嘲鈹戠€ｎ偅娅囬梺閫炲苯澧撮柍銉︽瀹曟﹢顢欓崲澹洦鐓曢柍鈺佸枤濞堟﹢鏌ｉ悢绋垮缂佽鲸鎸婚幏鍛村传閵夈倝鍋楅梻渚€鈧偛鑻晶顖炴煛鐎ｎ亗鍋㈢€殿喗鎮傚顕€鍩€椤掑倹宕叉繝闈涙川缁♀偓闂佺鏈划宀劼烽埀顒勬⒒娴ｈ櫣甯涢柟姝屽吹缁瑩骞樼拠鑼姦濡炪倖宸婚崑鎾绘煕濡崵鐭掔€规洘鍨块獮妯肩磼濡　鍋撻悽鍛婄叆婵犻潧妫濋妤€顭胯閸楁娊寮婚妸銉㈡婵﹩鍓氶悘鍫濃攽椤旂》鏀绘俊鐐扮矙瀵宕ㄧ€涙ê鈧兘鏌ら懝鐗堢【妞ゅ浚鍘界换婵嬪煕閳ь剟宕橀妸銏″瘱缂傚倷娴囨ご鎼佸箰閹间緡鏁囧┑鍌滎焾瀹告繃銇勯弴鐐村櫤闁挎稑妫濋弻锝嗘償閵堝孩缍堝┑鐐插级閿曘垹鐣疯ぐ鎺戝瀭妞ゆ梻鍋撳▓楣冩⒑闂堟侗鐒鹃柛搴℃惈椤洦瀵肩€涙鍘梺鍓插亝缁诲啯鍒婇崗闂寸箚妞ゆ牗顨呮禍楣冩⒑鐠囧弶鍞夋い顐㈩槸鐓ら柡宥庡幖鍥撮梺鍛婄☉閿曪絿鎹㈤崱娑欑厽闁硅揪绲借闂佸搫鎳忕划鎾诲蓟閻旂⒈鏁嶉柛鈩冾殔閺嗙喐銇勯弬鎸庡枠婵﹤顭峰畷鎺戔枎閹邦喓鍋樻俊鐐€栧▔锕傚川椤旂厧绨ラ梻浣告贡閸庛倝銆冮崨顖氼棜濠电姵纰嶉悡鐔兼煛閸愩劌鈧摜鏁崼鏇熺厽闁靛牆娲ゆ禍楣冩煏閸パ冾伃妤犵偛娲崺鈩冩媴鏉炴壆妫┑鐘愁問閸ｎ垳寰婇悾灞稿亾濮樼厧澧撮柛鈺冨仱楠炲鏁傞懞銉︾彨闂備礁鎲″ú锕傚磻閸岀偛绾фい鎾跺枔缁犻箖鎮楅悽娈跨劸閻㈩垵鍩栫换娑橆啅椤旂厧绠归梺浼欑悼閸忔﹢鐛幒妤€绠ｆい鎾跺Т瀵娊姊绘担鍛婂暈濞撴碍顨婂畷褰掓偋閸喎鍔呮繝鐢靛Т濞诧箓鍩涢幒妤佺厱閻忕偛澧介幊鍛亜閿旇偐鐣甸柡宀€鍠撻崰濠囧础閻愭澘鏋堥柣搴㈩問閸犳岸寮繝姘モ偓浣肝旈崨顓狀槹濡炪倖宸婚崑鎾绘煕閹垮啫鏋涙い顏勫暣婵″爼宕卞▎蹇婃嫛闂備胶顭堥鍥窗鎼淬劍鍋╅柛顭戝亝婵挳姊洪锝囥€掔紒鐘宠壘椤啴濡堕崱娆忣潷濠殿喗菧閸斿矁顣鹃梺缁樺姉閸庛倝鎮￠弴銏″€甸柨婵嗛娴滄繄鈧娲栭張顒佺┍婵犲浂鏁冮柕蹇曞У濞堫參姊虹€圭姵顥夋い锔诲灦閸┿垺鎯旈妶鍥╂澑闂佸搫鍟犻崑鎾绘煟閿濆懌鍋㈡慨濠傤煼瀹曟帒鈻庨幋鐘靛床婵犵數鍋犳竟鍫濈暦閻㈠灚顫曢柣鎰惈楠炪垺绻涢幋鐑嗙劷闁绘稏鍎遍埞鎴︻敊缁涘鍔告俊鐐茬摠閹倿鏁愰悙鍝勫嵆闁靛骏绱曢崢鐢告⒑鐠団€崇€婚悘鐐跺Г椤斿秹姊绘担钘夊惞闁哥姴娴风槐鐐寸節閸パ嗘憰濠电偞鍨崹鐟版暜闂備胶鎳撻悺銊ф崲閸岀儐鏁傛い鎰ㄦ寣閻熼偊鐓ラ柛鈩冾殘閸橆偆绱撴担铏瑰笡缂佽瀚板畷鐗堢節閸嬬晫鍠庣叅缂備焦顭囩粔褰掓⒒閸屾瑨鍏屾い顓炵墦椤㈡牠宕ㄩ妤€浜炬慨姗嗗幗缁舵煡鏌ｉ敐鍥у幋妞ゃ垺鐩幃娆撴嚑椤掑鏅┑锛勫亼閸婃牕顫忚ぐ鎺戠？鐎规洖娲ㄩ惌鍫ユ煥閺囩偛鈧綊鍩涢幋锔界厱婵炴垶锕銉モ攽椤曞棛鐣甸柡灞剧洴閹晠骞囨担鍦澒闁诲氦顫夊ú姗€宕濋弽顐ｅ床婵犻潧妫鈺傘亜閹捐泛孝鐎殿噮鍠楃换婵堝枈濡椿娼戦梺鍓茬厛閸ㄦ娊骞忛崘顔芥櫇闁逞屽墮瀹撳嫰姊虹紒妯虹仸閼垦兠瑰鍕煉闁哄瞼鍠栭獮鎴﹀箛椤撶姰鈧劙鏌ｉ姀鈺佺仴闁糕晜鐗犳俊鐢稿礋椤栵絾鏅滈梺鍛婃处閸嬪懎鈻撶紒妯肩瘈缁剧増菤閸嬫挸鐣烽崶褏鍘介柣搴ゎ潐濞叉牕鐣烽鍕剁稏婵犲﹤鐗嗛獮銏′繆椤栫偞鏁遍悗鍨埞鎴︽偐閸偅姣勬繝娈垮枤閺佸銆佸▎鎾冲唨妞ゆ挾鍋熼悰銉╂⒑鐟欏嫬绀冩い鏇嗗懎顥氶悷娆忓缁♀偓闂傚倸鐗婃笟妤呭磿瀹ュ鐓冪憸婊堝礂濞戞氨鐭嗗〒姘ｅ亾闁糕斂鍨洪幆鏃堝Ω閵壯屽晪闂備礁鎲￠崝鏍亹閸愵亞鐭堟い鏇楀亾婵﹦绮幏鍛存惞閻熸壆顐兼繝纰樻閸嬪倻绮堟笟鈧崺銏狀吋婢跺娅滄繝銏ｆ硾椤戝懘宕滈妸鈺傗拺闁告挻褰冩禍婵堢磼濞差亞鐣虹€殿喓鍔嶇粋鎺斺偓锝庡亞閸樹粙姊鸿ぐ鎺戜喊闁搞劋鍗抽幆鍐传閸曠數鍞甸悷婊冮鐓ら柣鏃傚帶閽冪喖鏌ㄥ┑鍡欏ⅱ闁汇倐鍋撻梻浣告惈閸燁偊宕愭繝姘仾闁告洦鍨遍崐鍨箾閸繄浠㈤柡瀣枛閺岀喖顢欓悡搴樺亾閸ф宓侀柛鎰靛枛椤懘鏌曢崼婵囧櫧妞は佸洦鈷戦柛蹇氬亹閵堟挳鏌￠崨顔锯槈妞ゆ洩缍侀獮搴ㄦ嚍閵夈垺瀚藉┑鐐舵彧缁蹭粙骞夐敓鐘茬畾闁割偆鍠撶粻楣冩偣閸ュ洤鎳愰弳銈夋⒑闂堟稒顥滈柛鐔告綑閻ｇ兘宕￠悜鍡樺瘜缂傚倷鐒﹂…鍥焵椤掑倸鍔嬬紒缁樼箞閹粙妫冨ù韬插灲閹顫濋埀顒勫炊瑜忛敍娑㈡⒑鐟欏嫬绀冮柛鈺傜墵瀹曚即宕卞☉娆戝幈闂佸搫娲㈤崝灞炬櫠閻楀牄浜滈柨鏂挎惈婵″ジ鏌嶇憴鍕伌闁诡喗鐟ч幑鍕惞鐟欏嫷鍤勯梻鍌欑閹芥粍鎱ㄩ悽鍛婂亱闁绘绮崑妯汇亜閺囨浜鹃悗瑙勬礃閿曘垽銆佸▎鎾村癄濠㈣泛顦伴崑鍛存⒑鐠囨煡顎楅柛妯荤矒瀹曟垿骞樼紒妯煎帗閻熸粍绮撳畷婊堟偄閻撳海鐣鹃柣蹇曞仩琚欓柡瀣叄閺岀喖鎮欓浣虹▏婵炲濯崹璺侯潖閾忚瀚氶柍銉ュ暱缁犳椽鏌ｉ姀鈺佺仭閻㈩垱顨嗙粚杈ㄧ節閸パ咁唶闁硅壈鎻徊鍧楊敊閺囥垺鈷戠紓浣股戠亸顓㈡倵閸偄绗掗摶锝夋煃瑜滈崜娆撳煘閹达富鏁婄痪顓炲槻婵稓绱撴笟鍥ф珮闁搞劌鐖奸悰顔跨疀濞戞ê绐涘銈嗙墬缁酣鎮￠幘鏂ユ斀闁绘劕寮堕ˉ鐘绘煕鐎ｎ偅宕岄挊鐔兼煙鏉堥箖妾柍閿嬪笒闇夐柨婵嗗椤掔喖鏌ｉ幒鏂夸壕闁靛洤瀚伴獮瀣攽閸パ勭暬婵°倗濮烽崑娑㈡晝椤忓牏宓侀柛銉墮缁狙囨偣娓氼垳鍘涢柛鐐茬秺濮婄粯绗熼埀顒€顭囪閹广垽宕奸妷銉э紮闂佸搫娲ㄦ慨鐑芥儗閸℃稒鍊甸柨婵嗛娴滄牕霉濠婂嫮鐭掗柡灞糕偓鎰佸悑闁告劑鍔夐崑鎾诲即閻斾警娲告俊銈忕到閸燁垶鍩涢幋锔界厵闁兼祴鏅涙禒婊堟煕閺冣偓閿曘垽寮诲☉銏犳閻犳亽鍔庨崝顖氼渻閵堝啫鐏€光偓閹间礁钃熼柛鈩冾殢閸氬鏌涢埄鍐︿粶闁稿鎹囧畷褰掝敃閵堝浂鍟庨梻浣烘嚀椤曨參宕曢幇顓烆嚤闁告洦鍓氶崣蹇斾繆椤栨稑顕滅痪顓炲⒔缁辨帡鎮埀顒勫垂鏉堚晜宕叉繛鎴烇供閸熷懏銇勯弮鍥у惞闁告垵缍婂铏圭磼濡鏆楅梺鍝ュУ閻楃娀鎮伴鈧浠嬵敃閵忕姷浜伴梻浣藉吹閸犳劕顭垮鈧崺娑欏緞閹邦厾鍘介梺缁樏崯鎸庢叏閳ь剟姊洪柅鐐茶嫰婢ь垶鏌＄€ｎ亗鍋㈢€殿喓鍔戦幊鐐哄Ψ閿濆嫮鐩庨梻浣告惈缁夊爼寮幖浣哥闁绘鐗滃▓浠嬫煟閹邦剦鍤熷褜鍓熼弻鏇㈠炊瑜嶉顓熴亜閵忊槄鑰块柟顔界懇瀵爼骞嬮悙鍏告倣婵犲痉鏉库偓妤佹叏閻戣棄纾绘繛鎴炩棨濞差亶鏁囬柕蹇曞Х閻ｆ椽鎮峰鍕叆闁伙綁鏀辩缓鐣岀矙濞嗙偓缍傞梻浣虹帛椤牏浜稿▎鎾村仾闁告洦鍨遍埛鎺楁煕鐏炲墽鎳嗛柛蹇撶焸閺岀喖鎼归锝呯３閻庤娲忛崕鎶藉焵椤掑﹦绉甸柛鐘愁殜瀹曟垿鍩￠崒妯圭盎闂婎偄娲﹂幐鐐櫠閺囩姷妫柟顖嗗懐楔闂佸搫澶囬埀顒佸墯閸氬骞栫划鍏夊亾瀹曞浂鍟堥梻鍌欒兌椤牓顢栭崶顒€绐楅柟鐗堟緲妗呴梺鍛婃处閸犳岸鎮块埀顒勬⒑閸︻厼浜鹃柟顖氳嫰铻為柕鍫濇川绾惧ジ鏌ｉ幇闈涘闁告柣鍊濋弻鏇㈠醇閻旂鈧劗鈧鍠涢褔鍩ユ径濠庢僵妞ゆ劧绲芥刊浼存⒒娴ｈ櫣甯涢柛鏃撶畵瀹曟粌鈽夊Ο閿嬬亖闂侀潧鐗嗛ˇ浼存偂濞戞埃鍋撻獮鍨姎缂佺粯甯炲褔鍩€椤掆偓閳规垿顢欑涵閿嬫暰濠碉紕鍋犲Λ鍕亱闂佸憡鍔戦崝澶娢ｉ崼鐔稿弿婵妫楅崢鎾煙婵傚绨界紒杈ㄦ崌瀹曟帒顫濋钘変壕闁告縿鍎抽惌鎾垛偓瑙勬礀濞层劑鎯岄崱妞尖偓鎺戭潩閿濆懍澹曢梻浣筋嚃閸犳宕曢幎鑺ュ仼闁跨喓濮甸悞浠嬫煥閺冨洦顥夌紓鍌涙崌濮婄粯绗熼埀顒勫焵椤掑倸浠滈柤娲诲灡閺呭墎鈧數纭堕崑鎾舵喆閸曨剛顦ㄥ┑锛勫仒缁瑥顕ｉ锕€绠荤紓浣姑禍褰掓⒑閼测斁鎷￠柛鎿勭畱鍗卞ù鐓庣摠閳锋帒銆掑锝呬壕濠电偘鍖犻崶锝傚亾閿曞倸閱囬柕澶堝劤閿涚喖姊虹憴鍕姸濠殿喓鍊濆畷鎴︻敂閸喓鍘遍梺鍝勬储閸斿矂鎮橀敓鐘崇厓闂佸灝顑呭ù顕€鏌＄仦鍓с€掑ù鐙呯畵楠炴垿骞囬澶嬵棨闂傚倷绶氶埀顒傚仜閼活垱鏅剁€涙ǜ浜滈柕澶涢檮鐏忣參鏌嶇拠鏌ュ弰濠殿喒鍋撻梺缁樼憿閸嬫挻绻涚亸鏍ㄦ珚闁诡喛顫夐妶锕傚箰鎼搭喕鍝楅梻浣告啞濡垹绮婚幋锔光偓鏃堝礃椤斿槈褔鏌涢埄鍐炬畼闁荤喐鍔欏娲偂鎼粹剝姣愰梺缁樼墪閵堢鐣峰ú顏勎ㄩ柨鏇楀亾缂佸墎鍋ら幃姗€鎮欏▓璺ㄥ姼婵炲瓨绮撶粻鏍箖瀹勬壋鏋庨煫鍥ㄦ惄娴犻箖鏌ｈ箛鎾寸闁告濮ょ粚杈ㄧ節閸ヨ埖鏅濋梺鎸庣箓濞诧箓宕抽鈧娲偡閹殿喚鏆涢梺鎼炲妼缂嶅﹪宕洪妷锕€绶炲┑鐐靛亾閻庡姊鸿ぐ鎺戜喊闁告搫绠撻崺鈧い鎺嶇劍瀹曞本鎱ㄦ繝鍐┿仢鐎规洏鍔嶇换婵嬪磼濮樺吋缍嬮梺璇插椤旀牠宕伴弽顓熷亯濠靛倸鎽滃畵渚€鏌″搴″箹缂佺姵鐩弻锝呂旈埀顒勬偋韫囨稑鍌ㄩ梺顒€绉甸埛鎴︽煟閻旂厧浜伴柛銈囧枎閳规垿顢欓懞銉ュ攭闂佺硶鏂傞崹钘夌暦婵傜唯闁挎梹鍎抽獮鎰版煟鎼粹€冲辅闁稿鎹囬幃妤呮晲鎼粹€愁潾閻炴熬绠撻弻锝嗘償閵忊晛鏅遍梺闈╃秵閸ｏ絽鐣峰鍫熷亜濡炲瀛╁▓楣冩偡濠婂懎顣奸悽顖楁櫊瀵偅绻濋崶銊у弮濠碘槅鍨拃锕€危閹绢喗鐓曢悗锝庡亝瀹曞本銇勯姀锛勬创闁诡喗鐟ч崚鎺旀喆閸曨偒浼栫紓鍌氬€搁崐鎼佸磹閻戣姤鍊块柨鏇氱劍閹冲矂姊虹拠鑼缂佽顑夊畷锟犲箮閽樺鎽曢梺鎸庣箓椤︻垶鎮″☉妯锋斀闁绘ɑ褰冮埀顒傜帛缁傛帡骞栨担鐟扳偓鍨箾閸繄浠㈤柡瀣堕檮閵囧嫰寮撮崱妤佹悙闁绘挴鈧剚鐔嗛悹杞拌閻擃剚绻涚粭鍝勫闁哄本鐩崺鍕礃椤忓懎娅戦柣搴㈩問閸犳绻涙繝鍌ゆ綎缂備焦顭囬悷褰掓煃瑜滈崜鐔煎春閳ь剚銇勯幒鎴濃偓鍛婄濠婂牊鐓犳繛鑼额嚙閻忥繝鏌￠崨顓犲煟妤犵偛绉归、娆撳礈瑜濈槐鍙変繆閻愵亜鈧牕螞娓氣偓瀹曟垿骞囬鐔哥彿濠电偞鍨崹娲偂濞嗘垟鍋撻悷鏉款伀濠⒀勵殜瀹曡櫕绂掔€ｎ偆鍘甸梺鍛婄懃椤︽壆浜搁敂閿亾鐟欏嫭绀堥柛鐘崇墵閵嗕礁螖閸涱厾锛滃┑顔斤供閸忔﹢寮歌箛娑欌拻闁稿本鑹鹃埀顒佹倐瀹曟劖顦版惔锝囩劶婵炶揪缍佸濠氭嚀閸ф鈷戞い鎺嗗亾缂佸鏁婚獮鍡涙倷閸濆嫮顔愬┑鐑囩秵閸撴瑦淇婇懖鈺冪＜闁归偊鍙庡▓鏇炃庨崶褝韬┑鈥崇埣瀹曘劑顢欓崗纰变画闂傚倷鑳堕…鍫ヮ敄閸涙潙纾归柛锔诲幗瀹曞弶绻涢幋娆忕仼缂佺媴绲剧换娑㈠幢濡ゅ啰顔婃繛瀵稿█缁犳牕顫忛搹鍦煓闁告牑鈧厖绱ｉ梻浣虹帛閻楁洟濡剁粙娆惧殨濠电姵纰嶉弲鎻掝熆鐠虹尨鍔熼柣銈傚亾濠碉紕鍋戦崐鏍箰妤ｅ啫纾婚柣鏃囨閻牓鏌ｉ幋锝呅撻柍閿嬪灴閺岀喖骞嗛弶鍟冩捇鏌℃担浠嬪摵闁逛究鍔嶇换婵嬪磼濞戞粎顢呴梻浣烘嚀缁犲秹宕硅ぐ鎺戠叀濠㈣埖鍔曢～鍛存煟濡椿鍟忛柛鐐扮矙濮婄粯鎷呴崨濠呯闂佺绨洪崐鏇綖韫囨哎浜归柟鐑樺灩閻ゅ懏绻濋棃娑樷偓鎼佸箟閿熺姴鐓曢柟杈鹃檮閳锋帡鏌涢銈呮灁闁愁垱娲熼弻鐔煎礂閻撳骸顫掗梺璇″枟椤ㄥ懘锝炲┑瀣闁绘垵妫欏В澶愭⒒娓氣偓閳ь剚绋撻埞鎺楁煕閺冣偓閸ㄥ灝鐣峰ú顏勭劦妞ゆ帊闄嶆禍婊堟煙閻戞ê鐏ユい蹇ｄ邯閺岋綁骞橀崘鍙夋闂佸搫鑻粔闈涱焽椤忓牆绠ユい鏇炴噺琚﹂梻鍌欑閹碱偄螞濞戙垹绐楅柟鐗堟緲妗呴梺鍛婃处閸ㄩ亶寮插鍫熺厵妞ゆ牕妫楅張顒€袙婢跺瞼纾介柛灞剧懆閸忓瞼绱掗鍛仯闁瑰箍鍨藉畷鐔碱敍濮樿京宕跺┑鐘垫暩婵瓨瀵奸敐澶嬪亜濡炲瀛╁▓婵囦繆椤愶富鏆掔紒鈧笟鈧棢婵鍩栭悡鐔煎箹濞ｎ剙鈧倕顭囬幇顓犵闁告瑥顦辨晶顏堟偂閵堝鐓忛柛顐ｇ箥濡插綊鏌涚€ｎ亜鈧潡寮婚敐澶婃闁割煈鍠楅崐顖炴⒑缁嬪尅鍔熼柡浣割煼楠炲啫鐣￠幍铏€婚棅顐㈡处閹尖晜绂掗崜褏纾奸柛鎾楀啩澹曢梺璇″枛閸婂灝顕ｇ拠娴嬫闁靛繒濮烽惈鍕⒑闁偛鑻晶瀵糕偓瑙勬礀缂嶅﹤鐣风粙璇炬棃鍩€椤掑啰绠芥繝鐢靛仩閹活亞寰婄捄銊﹀厹闁割偅娲栭崙鐘诲箹濞ｎ剙濡介柣鎾寸懇閺岀喖顢涢崱妤佸珔缂佽京鍋ゅ铏圭磼濡闉嶉梺鎼炲妼閻忔繈锝炶箛鎾佹椽顢旈崪浣诡棃婵犵數鍋為崹鐢靛椤撶姵鍏滈柍褜鍓熷缁樻媴閸涘﹤鏆堝┑鐐额嚋缁犳挸鐣烽幋锕€骞㈡俊鐐灮閸犳牕鐣烽崡鐐╂婵炲棗鏈€氫粙姊绘担渚劸闁哄牜鍓熼幊婵囥偅閸愩劎鍔﹀銈嗗笂閻掞箓宕愰幇顔瑰亾鐟欏嫭绀冮柛鏃€鐟╅悰顕€寮介妸锕€顎撻梺鍛婄缚閸庤崵妲愰鈧缁樻媴閸濄儳楔濠碘槅鍋夊▔鏇犲垝閸喐濯撮柛婵嗗濡粓姊洪懡銈呮灈闁稿锕ら妴鎺撶節濮橆厼鈧敻鏌ㄥ┑鍡欏嚬缂併劎绮妵鍕箳鐎ｎ亞浠鹃梺闈涙搐鐎氫即鐛崶顒夋晬婵絾瀵ч幑鍥蓟閻斿摜鐟归柛顭戝枛椤牆顪冮妶搴′簼缂侇喗鎸搁悾鐑藉础閻愬秵妫冮崺鈧い鎺戝閻撴洟鏌熼悜姗嗘畷闁抽攱鍨圭槐鎾存媴婵埈浜炵划顓☆樄闁哄矉绻濆畷顏呮媴闂€鎰瀳婵°倗濮烽崑娑⑺囬悽鍝ュ祦闁哄秲鍔嶆刊鎾煕濠靛嫬鍔ゆ繛鐓庮樀濮婄粯鎷呯粙娆炬闂佺顑呴幊鎰板箲閵忋倕绀嬫い鏍ㄧ☉娴犵厧鈹戦悙鍙夆枙濞存粍绻堝畷鎴﹀焺閸愵亞鐦堟繝鐢靛Т閸婃悂寮抽悢鐓庢瀬闁割偁鍎查埛鎴︽煟閹邦垱顥夐柛鏃傛暩缁辨帡鎮╅搹顐㈤瀺婵烇絽娲ら敃顏堢嵁閺嶃劍濯撮柛婵勫劚楠炴劕鈹戦悙瀛樺鞍闁糕晛鍟村畷鎴﹀箻缂佹鍘遍梺缁樺姌閸╂牜娑垫ィ鍐╃厓閻熸瑥瀚悘鎾煙椤旇娅囩紒杈ㄥ笒铻ｅ┑鐘崇閺嗘﹢姊婚崒娆掑厡缂侇噮鍨堕妴鍐幢濞嗗繐鐏婇柣蹇曞仩濡嫮绮婇锔解拻濞达絿顭堥ˉ蹇涙煕鐎ｎ亝鍣归悡銈嗘叏濡炶浜鹃梺绯曟櫆閻╊垶鐛幒妤€绠犻柕濞垮劤缁夋椽鏌℃担鐟板鐎规洖銈搁幃銈嗘媴瀹勭増鎲㈤梻鍌欑劍閻綊宕洪崟顖氬瀭閺夊牃鏅濋惌娆撴煙閻戞﹩娈旂紒鐘靛仱閺屾洘绻濊箛鎿冩喘缂備讲妾ч崑鎾绘⒒娴ｄ警鐒鹃悶姘煎亰瀹曟劕螖閸涱叀袝闁诲函缍嗛崰妤呭磹閻㈠憡鍋℃繛鍡楃箰椤忣亞鐥悙顒佸€愰柡灞剧洴婵℃悂濡烽敐鍛垝闂佽姤蓱缁诲嫰骞夐幖浣瑰亱闁割偅绻勯悷鏌ユ⒑缂佹ɑ灏伴柣鐔叉櫅椤繐煤椤忓嫬鐎銈嗘礀閹冲酣宕滄导瀛樷拺閻犲洩灏欑粻鏌ユ煙閸涘﹤鈻曠€殿喖顭烽幃銏㈠枈鏉堛劍娅撻梻浣告啞缁诲倻鈧凹鍠楃€靛ジ宕奸妷锕€鈧敻鎮峰▎蹇擃仾缂佲偓閸愨斂浜滈柕濞垮劵闊剚顨ラ悙璇ц含鐎殿喕绮欓、姗€鎮欓棃娑樼婵犵數鍋犻幓顏嗗緤娴犲绠熼柍鈺佸暞缂嶅洭鏌涢鐘插姕闁抽攱甯￠弻娑氫沪閹规劕顥濋梺閫炲苯澧存い銉︽尵閸掓帡宕奸悢铏规嚌闂侀€炲苯澧撮柣娑卞櫍瀵粙顢樿閺呮繈姊洪幎鑺ユ暠缁炬澘绉撮—鍐嚍閵夈倗绠氶梺褰掓？缁€渚€鎮″☉妯忓綊鏁愰崶褏娈ょ紓浣界簿妞村摜鎹㈠┑瀣仺闂傚牊绋愬▽顏堟⒑閸撹尙鍘涢柛銊ㄦ硾閻ｉ娑甸崨顐℃睏闂佸湱鍎ら幐鎼佸焵椤掆偓濞硷繝寮诲☉鈶┾偓锕傚箣濠靛懐鎸夊┑鐐茬摠缁秶鍒掗幘璇茶摕闁绘梻鍘ф导鐘绘煕閺囥劌澧绘俊顐ゅ仦缁绘稓鈧稒顭囬惌鎺旂磼閻樺磭澧い顐㈢箻閹煎湱鎲撮崟顐㈠箲闂備礁鎲℃笟妤呭储濠婂牆绠婚柛鎾茶兌閿涙粌顪冮妶鍡樼叆闁靛牊鎮傚畷锝夊礋椤撴稑浜鹃悷娆忓缁€鍐偓鍏夊亾闁归棿鑳跺畵渚€鏌熼悜妯烘闁哄啫鐗嗛悞鍨亜閹烘垵顏柣鎾茬窔閺屾盯濡烽鐓庮潽闂佺粯鎸哥换鎰扳€︾捄銊﹀磯闁惧繒鎳撻。娲⒑閸涘﹥鐓熼柛濠冪墵婵＄敻宕熼娑欐珕闂佸憡绻傜€氼剟鈥栭崼婵愭富闁靛牆绨肩花濠氭煕閻旈鎽犲ǎ鍥э躬瀹曞ジ寮撮悙鑼垛偓鍨攽閳藉棗鐏﹂柡鈧潏鈹惧亾濮橆偆鐭欐慨濠勭帛閹峰懘宕ㄦ繝鍐ㄥ壍闂備胶鎳撻崲鏌ヮ敄婢跺﹦鏆﹂柟瀵稿仧缁♀偓闂佺鏈划宥呪枔妤ｅ啯鈷戦梻鍫熺〒缁犵偤鏌涙繝鍐╃缂侇喖顭烽幊锟犲Χ閸モ晪绱冲┑鐐舵彧缂嶄線顢撻崶褜娼╅悹楦挎椤斿棗鈹戦悙鍙夆枙濞存粍绻堥崺娑㈠箣閿旂晫鍘卞┑鐐村灦閿曨偊宕濋悢鍏肩厓闁芥ê顦藉Ο鈧梺鍝勮閸旀垵顕ｉ幘顕呮晜闁告洖鐏氶崰妯肩磽閸屾瑧璐伴柛鐘崇墵閳ワ箓鎮滈悾灞界ウ濠碘槅鍨甸崑鎰閸忛棿绻嗘い鏍ㄧ缚閳ь兘鍋撻梺绋款儐閹瑰洤鐣疯ぐ鎺濇晝闁挎繂鎳庢导搴㈢節绾版ɑ顫婇柛銊﹀▕瀹曘垼顦撮柡渚囧枤閹瑰嫭绗熼婊冩暩闁荤喐绮岀粔褰掋€佸棰濇晣闁靛繒濮烽崝锕€顪冮妶鍡楃瑐缂佽绻濆畷顖濈疀濞戞瑧鍘遍梺缁樕戦崜姘枔閺囩姷纾肩紓浣诡焽閳洜绱掔紒妯肩疄鐎规洘鍎奸ˇ鎾煟閿濆棙銇濇慨濠冩そ濡啫鈽夊杈╂澖闂備胶顭堥敃銉ッ哄鍛灊闁割偁鍎辩壕濂告煟閹邦剦鍤熼柛妯诲劤閳规垿鎮欑€涙绋囧銈嗗灥濡鍩㈠澶婂窛妞ゆ洖鎳忛鏃堟⒑缂佹ê濮堥柟顖氳嫰閳绘挸顭ㄩ崟顒€寮挎繝鐢靛Т鐎氼喚鏁☉銏＄厵鐎瑰嫮澧楅崵鍥煙椤旀儳鍘撮柡灞芥喘閺佸啴鍩€椤掆偓閳绘挸鈹戦崼銏紳闂佺鏈悷锔剧矈閻楀牄浜滈柡鍥ф濞层倗澹曡ぐ鎺撶厱婵犻潧瀚崝姘扁偓娈垮枟閻撯€愁潖缂佹ɑ濯撮柣鐔煎亰閸ゅ鈹戦悙鎻掔骇闁绘濮撮悾鐑藉箛椤斿墽鐓撻梺鍝ュ枎閸炴煡宕惰閹芥洟姊洪棃娑辨濠碘€虫喘瀹曘垽骞樼紒妯锋嫼闂佸憡绋戦敃锔剧不閹剧粯鍊垫慨妯煎帶婢у鈧鍠楁繛濠囧箖閵忋倖鎯為悷娆忓缁憋繝姊绘担绛嬪殐闁搞劌瀛╅幏鍛存⒐閹邦剙鐏婇梻浣筋嚙鐎涒晠顢欓弽顓炵獥闁哄稁鍘介崑澶愭煟閹捐櫕鎹ｉ柡鍡畵閺岋綁骞樺畷鍥у摵濠碘剝褰冮悧濠冪┍婵犲浂鏁嶆繛鍡樺俯閸斿懘姊虹拠鎻掝劉闁圭鍟块～蹇涙惞鐟欏嫬鐝伴梺鑲┾拡閸撴盯顢欓崶鈺冪＝濞达絿鐡旈崵娆愩亜閹存繍妲搁柣锝囧厴閺佹捇鎮╅懠顒夊敶闂備浇濮ら敋妞わ附濞婇獮妤呭即閵忊檧鎷虹紓鍌欑劍钃辨い銉ョ墛閵囧嫰濡烽敂钘夌３閻庢鍠栫壕顓㈠焵椤掑﹦绉甸柛鐘愁殜閹繝鎮㈤梹鎰畾闂侀潧鐗嗛崐鍛婄妤ｅ啯鈷戠紓浣癸供濞堟梹淇婇锝庢疁闁糕斂鍨介獮妯侯熆閸曨剚顥堥柛鈹惧亾濡炪倖甯掔€氼剟鎮″鈧弻鐔告綇閸撗呮殸闂佺粯鎼换婵嬪蓟濞戙垹鐒洪柛鎰剁細濞岊亞绱撴担闈涘妞ゎ厼鍢查～蹇撁洪鍕炊闂侀潧顦崕鏌ユ偟閿熺姵鈷戠紒瀣儥閸庡繘鏌ㄩ弴銊ょ盎闁伙絽鍢茬叅妞ゅ繐瀚€閵娾晜鐓ラ柡鍥殔娴滃墽绱撴担绋款暢闁稿鐩崺鐐哄箣閿旇棄浜归梺鍦帛鐢晠宕濇径鎰€甸柣鎰嚀閳ь剚鐗曢—鍐寠婢舵ɑ缍庨梺鎯х箳閹虫挾鈧灚鐓￠弻锟犲炊閳轰椒绮堕梺鍐插槻椤﹂潧顫忓ú顏呭殥闁靛牆鎳忛悗顓㈡⒑閹肩偛濮€婵☆偄瀚伴幃楣冩倻閽樺顓洪梺鎸庢磵閸嬫挾绱掗悩宸吋闁诡喖缍婂畷鍫曨敂閸曨厽顕楀┑掳鍊楁慨鏉懨洪鐑嗘綎婵炲樊浜濋崑锟犳煙濞堝灝鏋熼柟鑼帶閳规垿顢欑涵宄颁紣缂傚倸绉撮敃銈夘敋閿濆鏁嗛柛鏇ㄥ亞閸旓箑顪冮妶鍡楃瑨閻庢凹鍙冮崺娑㈠箳閹炽劌缍婇弫鎰板醇閻曚椒鍝楅梺姹囧焺閸ㄩ亶鎯勯鐐茶摕闁靛鍎哄鈺呮煠閸濄儲鏆╅柛妯圭矙濡懘顢曢姀鈥愁槱闂佸搫琚崝鎴濈暦椤愶附鎯為柛蹇擃槸娴滅偓绻涢崼婵堜虎闁哄鍠庨埞鎴︽倷鐠囇嗗惈閻庤娲樺浠嬪极閹剧粯鍋愰柟缁樺笧閻涒晜淇婇悙顏勨偓鏍ь潖瑜版帒纾块柟鍓佹櫕瀹撲線鏌涢鐘插姕闁抽攱鍨块幃褰掑炊閵娿儳绁烽梺鎼炲€涙禍顒傛閹炬剚鍚嬮柛娑卞櫘濡箓鎮楃憴鍕闁搞劌鐏濋悾鐑藉础閻戝棙瀵岄梺鍝勬川閸犳劙濡靛┑鍥舵闁绘劘鎻懓鎸庛亜閵忥紕鎳囬柟顔煎⒔娴狅箓鎸婃径宀婂敹婵犵數濮烽弫鎼佸磻閻樿绠垫い蹇撴缁躲倝鏌涜閵囨盯鍩€椤掑﹦鐣电€规洖銈告俊鐑藉Ψ閿曚胶鍙戦梻鍌欑劍鐎笛呮崲閸屾娑欐償閵忋埄娲稿┑鐘诧工閻楀﹪鎮¤箛娑氬彄闁搞儜宥呬紣婵犫拃鍐ㄧ骇闁靛洤瀚版俊鐑藉Ψ瑜嶉埅閬嶆⒑闁偛鑻晶鍙夈亜椤愩埄妲搁悡銈夋煛瀹ュ骸骞栭崶鎾⒑閸涘﹦鈽夐柨鏇樺劦瀹曪綀绠涘☉娆戝帗閻熸粍绮撳畷婊堟偄閻撳氦鎽曢梺鎸庣箓閹叉﹢鎮㈤崗鐓庝簵闁圭厧鐡ㄧ换鍌溾偓鍨叀濮婄粯鎷呮笟顖滃姼濡炪倖鍨甸幊姗€寮崘顔嘉ㄧ憸搴＄暦閸欏绡€闂傚牊渚楅崕鎰版煕鐎ｃ劌濮傛慨濠傤煼瀹曞ジ鎮㈠畡鎵偓顒勬⒑闂堟侗妲撮柡鍛矒閹€斥槈濡繐缍婇弫鎰板川椤斿吋娈橀梻浣告憸閸犳捇宕戦妶澶婅摕闁绘柨鎽滈悷褰掓煕椤垵鏋涙い顐㈡搐铻栭柣姗€娼ф禒锕傛煥閺囨ê鐏查柕鍡曠閳诲酣骞橀弶鎴炵暟闂備礁鍟块幖顐︻敄閸ャ劎鈻旈柡灞诲劜閳锋帡鏌涚仦鍓ф噮闁告柨绉归弻锝夘敂閸曨厾楔閻庤娲濋～澶屾崲濠靛棭娼╅柨婵嗗€告禍楣冩煥閺囩偛鈧悂鏌嬮崶顒佺厪闊洤顑呴悘顕€鏌ㄥ☉娆戠煉婵﹨娅ｉ埀顒€婀辨慨鐢稿Υ閸愵喗鐓欐い鎴炲劤閸斻儵鏌曢崶銊ュ妤犵偞甯￠獮姗€宕楅崨顔炬綎闂備浇顕уù鐑藉箠閹惧鐝跺┑鐘叉搐缁愭鏌″搴″箹缂佲偓閸儲鈷戞い鎺嗗亾缂佸鏁婚崺娑㈠箣閻樼數锛濇繛杈剧秬閸嬪倿骞嬮悩杈╁墾闂佺粯顨呴悧蹇曠不妤ｅ啯鐓曟繛鍡楁禋濡狙囨煠閺夎法浠㈤柍瑙勫灴閺佸秹宕熼浣圭槗闁诲氦顫夊ú婊堝窗閺嶎厹鈧礁鈽夊鍡樺兊闁哄鐗冮弲婊冾熆閹达附鈷掗柛灞剧懅椤︼箓鏌ｉ妶鍛悙妞も晛銈告俊姝岊槼濠殿垰銈搁弻锛勪沪鐠囨彃濮庣紒鐐劤椤兘寮婚悢鐓庣闁逛即娼у▓顓㈡⒑閸涘娈曞┑鐐诧躬瀵寮撮敍鍕澑闂佸搫娲ㄩ崐顐﹀閵堝棛鍘遍梺闈涚墕濡鎮橀幘顔界厸鐎光偓閳ь剟宕伴弽褏鏆︽俊銈呮噺閸ゅ啴鏌嶉崫鍕偓褰掝敊閸愵喗鈷掑ù锝呮啞閸熺偤鏌＄仦璇插缂侇喗妫侀妵鎰板箳閹寸姷鏆梻浣芥硶閸犳挻鎱ㄩ悽绋跨；闁告洦鍨遍悡鏇熺節闂堟稑顏╅柛鏂诲€濋弻锝夋晝閳ь剟鎮ч幘鎰佹綎濠电姵鑹剧壕鍏兼叏濡搫鑸规い銈傚亾缂傚倸鍊风粈渚€顢栭崱娆愭殰闁炽儱纾弳锕傛煙閹増顥夐柟纭呭煐閵囧嫰骞樼€电硶妲堟繛瀛樼矒缁犳牠骞冨畡鎵虫瀻闊洦鎼╂禒楣冩煟韫囨挻绂嬮柛妯垮Г缁岃鲸绻濋崶鑸垫櫇闂佹寧绻傚ú銊╂偪閸曨垱鍊垫繛鍫濈仢閺嬫稒銇勯鐘插幋妤犵偛鍟存慨鈧柕蹇曞У閻庢娊鏌℃径濠勫闁告柨绉撮埢宥夊箻缂佹ǚ鎷绘繛杈剧秬濞咃絿鏁☉銏＄厵缂佸瀵ч幉鎼佹煃瑜滈崜姘辩矙閸儱鐤炬繛鍡樺灱婵娊鏌涘┑鍡楊仱闁衡偓娴犲鐓ユ繛鎴灻鈺伱瑰鍐﹀仮闁哄本绋掔换娑㈠垂椤旂懓浜炬繝闈涙閺嗭箓鏌曡箛銉хシ濞存粌缍婇弻鐔兼倻濡櫣浠煎銈忓瘜閸ｏ絽顫忓ú顏呭仭闁规鍠楅幉鑲╃磽娴ｇ瓔鍤欓悗姘緲椤曪綁骞庨懞銉︽珕闂佸吋浜介崕鍗烆嚕閸喒鏀介柨娑樺娴犫晜銇勯弴鍡楀椤╂煡鏌熼鍡楁湰鐎靛矂姊洪棃娑氬闁哥噥鍋婇幃姗€顢旈崨顒傜畾濡炪倖鍔戦崹褰掑汲濞嗘挻鐓熼柨婵嗘搐閸樻挳鏌＄仦鑺ヮ棞妞ゆ挸銈稿畷銊╊敍濮橆剛顔囧┑鐘垫暩閸嬬娀骞撻鍡欑闁逞屽墯閵囧嫰顢曢姀鈺傂﹂悶姘懅閳ь剙鍘滈崑鎾绘煃瑜滈崜娑樜ｉ幇鏉跨閻犲洩灏欓敍婊冣攽椤旀枻渚涢柛蹇旓耿瀹曟垿骞樼拠鑼啇婵炶揪绲介幗婊堟晬濞嗘挻鈷戠憸鐗堝笚閿涚喓绱掗埀顒佹媴閸濆嫷妫滈梺鑽ゅ枛閸嬪﹤銆掓繝姘€甸柨婵嗙凹缁ㄧ粯銇勯幒瀣仾闁靛洤瀚伴獮鍥敂閸℃瑧鍘梻浣告惈鐞氼偊宕濋幋锕€绠栭柕蹇嬪€曟导鐘绘煕閺囩喎鐏熼柛銊ㄥ吹濡叉劙骞掑Δ鈧粻娑欍亜閹炬瀚弶褰掓⒒娴ｅ憡鎯堝璺烘喘閸┾偓妞ゆ帊绀佹晶顖炴煕濮橆剦鍎旀鐐寸墱閸掓帡宕楁径濠佸閻庤娲栧ù鍌炲疮閸儲鈷掗柛灞剧懆閸忓本銇勯鐐靛ⅵ妞ゃ垺鐗犲畷銊╁箹椤撶喐娅堥梻浣告啞缁嬫帒顭囧▎鎾村亗婵せ鍋撻柡宀€鍠愬蹇斻偅閸愨晩鈧秹姊虹粙娆惧剱闁告梹鐟╁濠氭偄閾忓湱锛滃┑鈽嗗灥濞咃綁鎮烽幇顔剧＝濞达綁娼ф俊铏圭磼椤旂晫鎳冩い顐㈢箰鐓ゆい蹇撳椤旀劙姊虹紒妯哄缂佷焦鎸冲畷鎴﹀箻鐠囨彃鍞ㄥ銈嗘尰婢规洟宕戦幘璇茬闁冲搫鍟伴惁鍫ユ⒑閹肩偛鍔€闁糕剝蓱閸熷搫鈹戦悩鍨毄闁稿鍋ゅ畷褰掝敍閻愭彃鐎悷婊呭鐢帞娑甸埀顒勬⒑鐟欏嫬鍔跺┑顔哄€濋幃陇绠涢幘顖涙杸闂佺粯鍔樼亸娆愮閵忋倖鐓曢柡鍐ｅ亾缁炬澘绉规俊鐢稿礋椤栵絾鏅濆銈嗗姦濠⑩偓缂併劎鏅槐鎾存媴娴犲鎽甸梺鍦焾椤兘鐛箛娑樺窛闁哄鍨崇槐鍫曟⒑閸涘﹥绀冮柛顭戝灦瀹曟洟鎮界粙鑳憰濠电偞鍨堕崺鍐磻閹剧粯鏅查幖绮光偓鑼嚬闂佽绻愮换鎴炵珶閸℃瑦顫曢柟鐑樺灩閺嗗棝鏌涢幇闈涙灈闁圭晫鏁哥槐鎾存媴閾忕懓绗＄紓浣筋嚙閻楀棝鎮鹃悜钘夐唶闁哄洦銇涢崑鎾诲冀椤撗勬櫈濡炪倖宸婚崑鎾寸箾鐠囇呯暤闁诡噯绻濆鎾閳ユ枼鍋撻崼鏇熺厽闁归偊鍘肩徊濠氭煃闁垮顥堥柡宀嬬秮楠炴瑩宕橀妸褌鍝楁俊鐐€ら崣鈧繛澶嬫礋楠炲骞橀鑲╊槹濡炪倖甯掗崑鍡椢ｇ憴鍕瘈婵炲牆鐏濋弸娑㈡煥閺囨ê鈧繈鍨鹃敃鈧悾锟犲箥椤旇姤顔曢梻浣告贡閸庛倝宕归悢鐓庡嚑閹兼番鍔嶉悡娆撴煙绾板崬骞栨鐐搭殘閹噣鏁冮崒娑掓嫽婵炶揪绲介幉锛勬嫻閿熺姵鐓曟俊顖滃Т濞诧箓宕戦妶澶嬬厪濠电倯鍐ㄦ殭闁诲繐锕弻鐔兼嚃閳哄媻澶嬩繆閹绘帗鍤囩€规洟娼ц灃闁逞屽墴閸╃偤骞嬮敂钘変汗闂佸湱绮敮妤€鈻撶捄渚富闁靛牆鍊瑰▍鍥煕韫囨棑鑰挎鐐插暙铻栭柛娑卞枟濞呮粓鏌熼懖鈺勊夐柍褜鍓濈亸娆撴儎鎼粹檧鏀介柣鎰▕閸ょ喎鈹戦鑺ュ唉濠碘€冲缁瑥鈻庨悙顒傜▉闂備焦鍎崇换鎰耿鏉堚晛顥氶柛蹇涙？缁诲棙銇勯弽銊х畺妞ゅ繒濮撮湁闁绘挸瀛╅幖鎰版煃鐟欏嫬鐏撮柛鈹垮劦瀹曞崬顪冮崜褏娉块梻浣筋嚙鐎涒晠鎯岄鈧畷锟犲礃瀹割喖娈ㄩ梺鐓庮潟閸婃劙宕戦幘缁樻櫜閹肩补鍓濋悘鍫ユ⒑缂佹ê濮囬柨鏇樺劦婵＄敻宕熼姘鳖唺閻庡箍鍎遍悧鍡涘储閿熺姵鈷戦柛娑橆焵閹达箑绠栭柛灞惧嚬濞兼牗绻涘顔荤盎缂佺姴缍婇弻锝夊箛椤撶偟绁锋繝娈垮枛椤﹂潧顫忓ú顏勪紶闁告洦鍓欏▍銈夋⒑閻戔晜娅撻柛銊ㄦ硾閻ｅ嘲煤椤忓嫮鍔﹀銈嗗笂闂勫秵绂嶅鍫熺厵闁绘垶锚閻撯偓闂佸憡姊婚崰鎾舵閹烘挸绶炴俊顖滃劋閻濇繈姊洪崫鍕拱闁烩晩鍨跺畷娲晬閸曘劌浜鹃柨婵嗛婢т即鏌ｉ敃鈧悧鎾诲箖濡ゅ啯鍠嗛柛鏇ㄥ墰椤︺劑姊洪幐搴㈢８闁搞劏妫勯悾宄懊洪鍕姶闂佸憡鍔忛弲娑㈩敁閹剧粯鈷戦梻鍫氭櫅閻︽粓鏌涘Ο缁樺€愮€规洘鍨块獮妯呵庨鈧禍婵嬫⒑閸涘﹤濮€闁哄倷绶氶獮蹇曠磼濡偐鐦堥梺姹囧灲濞佳冪摥濠德板€楁慨鎾箟閿涘嫮鐭夌€广儱鎷嬮悡銉╂煕閺囥劌骞樻い鏃€娲熼弻锝夋偐閸欏宸堕梺鍛婂姉閸嬫捇宕板Ο鑲╃＝闁稿本鐟х拹浼存煕閻樻剚娈滈柟顔惧厴閸╋繝宕ㄩ姘便偊闂備礁婀遍崕銈夊吹閿曞倸绫嶉柛顐ｇ箘閸旓箑顪冮妶鍡楃瑨闁稿﹥鎮傝棢婵﹩鍏橀弨浠嬫煟濡櫣锛嶆い锝嗙叀閺岋綁骞橀崘鍙夋閻庢鍠栭悥濂稿箖濞嗘挸绾ч柟鎼幐閸嬫挸顭ㄩ崟鈺€绨婚梺鍝勫€归娆徫熼埀顒勬⒑閸濆嫮鐒跨紒缁樼箞瀹曟椽鍩€椤掍降浜滈柟鍝勭Х閸忓本銇勯埡鍐ㄥ幋闁诡喗顨婇弫鎰償閳ヨ尙鏁栭梻浣告啞閿曘垺绂嶉崼鏇炶摕闁挎繂鐗忛悿鈧梺鍝勬川閸嬫鍒掗懜鐢电瘈闁冲皝鍋撻柛灞剧矌閻撴捇姊洪棃娑欘棞闁稿﹤鐏濋锝嗙節濮橆儵銊╂煥閺冣偓閸庢娊鐛崼銉︹拻濞达綀娅ｇ敮娑㈡煛鐏炶濮傛鐐寸墵椤㈡洟鏁愰崶鑸电カ闂傚倷绶￠崜娆戠矓閻㈠憡鍋傛繛鎴欏灪閸婂爼鏌ｉ幇顒備粵婵炲懏娲熷顐﹀醇閵夛腹鎷洪梺鍛婄箓鐎氼垶锝為敃鍌涚厱闁哄倸娼￠崣鍕煕閳规儳浜炬俊鐐€栫敮鎺楁晝閿斿墽鐭撻梻鍫熻€介悷閭︾叆闁告侗鍘哄▽顏堟煟鎼达絾鏆╅柛妯犲洦鍋╂繝闈涱儏缁€瀣亜閹达絽袚閻庢艾銈稿缁樻媴閸涘﹤鏆堢紓浣筋嚙閸婂鍩€椤掍礁鍤柛妯恒偢閺佸啴濮€閵堝懐顓煎銈嗘煥婢т粙鏁嶅鍫熺厽閹兼惌鍨崇粔鐢告煕鐎ｎ亜顏柟顔斤耿楠炴﹢顢欓悾灞藉箞闂備礁鍟块幖顐﹀疮椤愶絿顩烽弶鍫厛濞堜粙鏌ｉ幇顒佲枙闁稿孩妫冮弻鈩冩媴缁嬫寧娈婚梺绯曟杹閸嬫挸顪冮妶鍡楃瑨閻庢凹鍠栭悾鍨瑹閳ь剟寮婚弴锛勭杸濠电偞鍎虫禍楣冩煠绾板崬澧伴柣锝夌畺濮婄粯绗熼埀顒€顭囪閹囧幢濞戞顔嗛梺鐟扮摠缁诲秴顭囬弽銊ょ箚闁靛牆鎳忛崳娲煟閹捐泛鏋涢柡灞炬礃瀵板嫬螣閻戞浜炵紓鍌欓檷閸斿酣宕㈣瑜颁線姊洪幖鐐插妧鐎广儱鐗嗛幆鍫ユ⒒娴ｇ瓔鍤冮柛鐘愁殜閹兘鍩￠崨顐熷亾娓氣偓瀵噣宕煎┑鍫Ч闂備線娼ч…鍫ュ磿閻楀牏鐝堕柡鍥ュ灪閳锋垹鐥鐐村櫤鐟滄妸鍛＜闁绘ê鍟块悘鈺侇熆鐟欏嫭绀嬬€规洜顭堣灃濞达絽鎼獮鎰版⒑鐠囪尙绠抽柛瀣█椤㈡俺顦圭€规洘绻傞～婵嬫嚋閻㈤潧骞堥梻渚€娼ч…鍫ュ磿闁秴鐒垫い鎺嗗亾婵炲皷鈧剚鍤曢悹鍥ㄧゴ濡插牊绻濇繝鍌氼劉濮濆洤鈹戦敍鍕杭闁稿﹥鍨垮畷婵嗙暆閸曨偆鐤囧┑顔姐仜閸嬫挻顨ラ悙鑼妤犵偛顑夐弫鍌炴寠婢跺鐩庨梻鍌欑閹诧紕缂撻崸妤€纾块柟鍓佺摂閺佸﹪鏌￠崶銉ョ仾闁抽攱鍨块弻锝夋偄閻撳簼鍠婇梺鎼炲€楅崰鏍蓟濞戞埃鍋撻敐搴′簽婵炲弶鎸抽弻鐔碱敊閹傚摋闂侀潧娲﹂崝娆撶嵁閹烘绠婚悹鍝勬惈缁犵偤姊绘担绛嬪殭闁告垹鏅槐鐐哄幢濞戞锛涢梺鍛婁緱閸橀箖寮抽敂閿亾閸忓浜鹃梺鍛婃处閸撴盯宕㈤崨濠勭閺夊牆澧介幃濂告煙閾忣偅灏伴柟渚垮姂瀹曞ジ濡烽敂鎯у箥婵＄偑鍊栭悧妤冪矙閹烘澶愬醇閵夛妇鍘遍梺闈浥堥弲婵嬫偩濞差亝鐓欑€规洖娲ら埢鍫熴亜閵忊槅娈滈柛鈹惧亾濡炪倖甯掔€氼剟宕ョ憴鍕╀簻闁圭儤鍨甸顏堟煃闁垮绗掗棁澶愭煥濠靛棙宸濋柟钘夊€块弻娑㈠Χ閸℃瑦鍣紓浣介哺鐢偟妲愰幒鎳崇喖宕崟鍨秿闂傚倷鑳堕幊鎾剁不瀹ュ鍨傚┑鐘宠壘閻掑灚銇勯幒鎴姛缂佸鏁婚弻娑㈡偐瀹曞洤鈷堝┑鐐村灩閺佸宕洪埀顒併亜閹烘垵顏柍閿嬪灴閹嘲鈻庤箛鎿冧患闂佸憡妫侀崺鏍ㄧ┍婵犲浂鏁冮柕蹇曞娴煎啴姊鸿ぐ鎺撴暠闁搞劌娼￠獮鍐閵堝懐顦ч梺鍏肩ゴ閺呮盯鐛Δ鍛拻濞达絽鎲￠幆鍫ユ煕婵犲倹璐￠柍褜鍓涢悷鎶藉炊瑜忛悿鍛存⒑瑜版帗锛熼柣鎺炵畵閹繝鎮㈤崗鑲╁幗闂佸搫鍟悧婊兾涢幋鐘电＜濠㈣泛顑嗛妵婵嬫煛瀹€瀣？濞寸媴绠撳畷婊嗩槼闁告帗鐩娲倷閽樺濮风紓浣哄У閹瑰洭鎮伴閿亾閿濆簼绨撮柡鈧禒瀣厱闁靛鍨哄▍鍐⒑椤撗冪仩闁宠鍨块弫宥夊礋椤愨剝婢€闂備胶顭堥…鍫ュ磹濠靛棛鏆﹂柟杈剧畱缁€瀣亜閹般劌浜惧┑鐐叉▕娴滄粌娲块梻浣稿閸嬫帒顭块埀顒傜磼閵娧冨幋婵﹤顭峰畷鎺戔枎閹烘垵甯紓鍌欑贰閸ｎ噣宕归崼鏇炴瀬闁告劦鍠栭～鍛存煟濞嗗苯浜鹃梺缁樺笧閺咁偊骞夐崨濠冨劅闁挎繂娲ㄩ悞鍧楁⒑閸︻厼鍔嬫い銊ユ瀵彃鈹戠€ｎ偆鍘遍柣蹇曞仜婢т粙鍩ユ径濞掑綊鎮╅崣澶嬪創濡炪値浜滈崯瀛樹繆閸洖骞㈡繛鍡楁禋濞肩兘姊绘笟鈧褍煤閿曞倹鍎庢い鏍ㄦ皑閺嗭箓鏌熸潏鍓х暠缂佺姴顭烽幃褰掑炊椤忓嫮姣㈤梺姹囧€愰崑鎾寸節閻㈤潧浠╅柟娲讳簽瀵板﹥绂掔€ｎ亞鐤呴梺璺ㄥ枔婵參寮崶顒佺厵缂佸娉曢崙鍦磼鐠囧弶顥㈤柡宀嬬秮楠炲洭宕楅崫銉ф晨闂備線鈧偛鑻晶顖炴煟濡や焦绀堥柛娆忔嚇閹鐛崹顔煎濡炪倧瀵岄崹铏珶閺囩喓绡€婵﹩鍘鹃崢鐢告⒑鐠団€崇€婚柛娑卞墴閸嬫姊绘担渚劸妞ゆ垵妫濋獮鎰偅閸愩劎鐤呴梺鍦檸閸犳牜绮堢€ｎ偁浜滈柟鐑樺灥娴滅偞淇婇煫顓炲祮婵﹤鎼晥闁搞儜鍛Ф闂備焦鎮堕崝蹇旂椤掑嫬鏋佹い鏇楀亾闁轰焦鎹囬幃鈺呮惞椤愶絿褰搁梻鍌欒兌缁垶宕濋弽顐ょ焾闁圭虎鍠栫紒鈺伱归悩宸剱闁绘挻娲熼弻鏇熷緞閸繂顬堥梺缁樻尰閸旀妲愰幘鎰佸悑闁糕剝顨堟导灞解攽椤旂》鏀绘俊鐐舵閻ｇ兘顢曢敃鈧粈瀣亜閺冨倸浜炬い搴℃喘濮婄粯鎷呮笟顖滃姼闂佸搫鐗滈崜娑㈠箲閵忋倕绀嬫い鎾跺С缁楀姊虹紒妯虹伇濠殿喓鍊濋崺娑㈠箳濡や胶鍘遍柣蹇曞仦瀹曟ɑ绔熷鈧弻宥堫檨闁告挻宀搁獮鍐磼濮樿鲸娈鹃梺鍦濠㈡绮婚悷鎳婂綊鏁愰崨顔藉枑闂佹寧绋掗悷鈺侇潖妤﹁￥浜归柟鐑樻惈缁辩數绱撴担鎻掍壕婵炶揪绲介幖顐λ夊鑸电厽闁绘梻鍘ф禍鐗堢箾閹炬剚鐓奸柟顔筋殜閺佹劖鎯斿┑鍫濆毈闂備礁婀卞▍銏㈢礊娓氣偓瀵鏁愭径妯绘櫍闂佺粯鍔栭幆灞轿涢悙鐑樷拺闂傚牊绋掗ˉ鐐烘偨椤栨稑娴柨婵堝仜閳规垹鈧綆鍋呭▍婊堟⒑閸涘﹣绶遍柛鎾寸懇钘熸慨姗嗗厴閺€浠嬪箳閹惰棄纾规俊銈勭劍閸欏繘鏌ｉ幋锝嗩棄缁惧墽绮换娑㈠箣閺冣偓閸ゅ秹鏌涢妷顔煎闁稿鍔庣槐鎺斺偓锝庝簽娴犮垽鏌ｆ惔顔煎箺濞ｅ洤锕俊鎯扮疀閺囩偛鐓傞梻浣告憸閸ｃ儵宕戦崱娆忓灊閻犲洦绁村Σ鍫熶繆椤栨氨绠扮紓宥咃躬瀵偊骞囬弶鍨獩濡炪倖妫佸▔鏇€侀崨顖滅＝闁稿本鐟чˇ锔姐亜閹存繂顏繛鍡愬灩椤繈顢楁径瀣▉缂傚倸鍊烽悞锕佹懌婵犳鍨遍幐鎶藉蓟閿曗偓铻ｅ〒姘煎灡绗戦梻浣筋嚃閸ㄦ娊宕戦妶鍜佹綎婵炲樊浜滄导鐘绘煏婢跺牆鍓鹃柨婵嗩槹閻撴洟鏌￠崘锝呬壕闂佽崵鍠嗛崕鐢稿箖妤ｅ啯鍊婚柦妯侯槺椤斿懘姊洪懞銉冾亪藝鏉堫煈娈介柛銉墯閳锋垿鏌涢敂璇插箹濞寸姵妞介弻娑㈠棘鐠恒剱銏°亜椤忓嫬鏆炵紒鍌涘笧閳ь剨绲婚崝澶愬磻閹惧鐟归柍褜鍓欓锝夘敋閳ь剙鐣烽悡搴樻斀闁糕剝鐟у畷鍝勨攽閿涘嫬浜奸柛濠冪墵楠炴劙鎳￠妶鍡楀簥闂佸憡娲﹂崹閬嶅磿鎼淬劌绠规繛锝庡墮閻忣喚绱掗埦鈧崑鎾剁磽娴ｅ搫浜炬繝銏★耿钘濋弶鍫氭櫅椤ユ岸鏌涜椤ㄥ棝鎮￠弴銏″€甸柨婵嗛娴滅偞绻涢幓鎺旀憼闁靛洤瀚版慨鈧柨娑樺閳峰矂鎮楃憴鍕８闁告梹鍨块妴浣糕槈濡粍妫冮崺鈧い鎺嶈兌椤╂煡鏌ｉ幇闈涘缂佺娀绠栭弻鐔衡偓鐢殿焾娴犳粎绱掑Δ浣侯暡缂佺粯鐩畷銊╊敇閻旈攱鐣婚梻浣告惈閼活垳绮旈崜浣诡潟闁圭儤鍤﹂悢鐑樺珰闁哄被鍎抽埀顒佹そ濮婄粯绗熼埀顒€顭囪閹囨倷閻㈢數顦繛杈剧到閹芥粓寮抽敂鑺ュ弿婵＄偠顕ф禍楣冩⒑缁洘娅囬柛瀣ㄥ€濋獮鍐ㄢ枎閹垮啯鏅㈤梺閫炲苯澧存い銏℃閵囨劙骞掗幘顖涘闂備胶顭堥張顒勬偡瑜旇棟闁挎梻鏅弧鈧梺閫炲苯澧撮柡灞芥椤撳吋鎷呴幓鎺嶅闂佹寧娲栭崐鎼佹煁閸ャ劎绡€闁靛骏绱曠粻姘亜椤愩埄妯€閽樻繈鏌ｅΔ鈧悧濠囧磿閻斿吋鐓ユ繝闈涙椤忣偊鏌ｉ悢鍝ョ疄婵﹦绮幏鍛存倻濡儤鐣┑鐘媰閸涱喗鐝梺鍛婂笚鐢繝銆佸☉銏″€烽柡澶嬪灣缁ㄧ敻姊绘担铏瑰笡婵☆偄鍟村鏌ユ嚑椤掍礁搴婇梺绯曞墲缁嬫帡鎮¤箛娑欑厱妞ゆ劧绲跨粻鎾绘煃瑜滈崜娆撳箟閿涘嫮鐭夌€广儱顦粈鍫㈡喐韫囨洖顥氶柦妯侯棦瑜版帗鏅查柛顐ゅ櫏娴犫晠鏌ｉ姀鈺佺仭闁烩晩鍨跺濠氬Ω閳轰礁宓嗗┑鈽嗗灥濞咃絾瀵奸崼銉︹拺缂備焦眉缁堕亶鏌涢敐蹇曞埌闁伙絽鍢查～婊堝焵椤掑嫨鈧礁鈻庨幇顕€妾梺鍛婄☉閿曘儱鈻撻弬搴撴斀闁绘灏欏Λ鍕煛婢跺﹦姘ㄩ柛瀣崌楠炲洭寮剁捄顭掔幢闂備胶鎳撴晶鐣屽垝椤栫偞鍋傞柣鏂垮悑閻撴瑩鏌ｉ幋鐏活亪鎮橀埡浼卞綊鎮╁畷鍥ㄥ垱闂佸搫鏈ú鐔风暦閹偊妲诲銈呮禋閸樹粙銆冮妷鈺傚€烽柡澶嬪灦鐠囩偤鎮楃憴鍕鐎规洦鍓熼垾鏃堝礃椤旇偐鐣鹃悷婊勭矊铻炴繝濠傜墛閳锋帡鏌涚仦鎹愬闁逞屽墴椤ユ挾鍒掗崼鐔虹懝闁逞屽墴楠炲啴宕稿Δ鈧悙濠冦亜閹烘埊鍔熺紒瀣箲缁绘繈濮€閿濆懐鍘梺鍛婃⒐濞茬喎鐣疯ぐ鎺戠＜闁绘劕顕崢閬嶆偡濠婂啴鍙勯柕鍡楀暣瀹曘劑顢涘鈧粭澶愭⒑閸濆嫮袪闁告柨娴风划缁樸偅閸愨晝鍘遍梺鏂ユ櫅閸欐劙骞嬮悩杈╁墾濡炪倖鎸炬慨椋庡婵傚憡鐓熸繛鍡樺姉閹冲啯绻涚拠褏鐣甸柟顔光偓鏂ユ瀻闁圭偓娼欓埀顒傛暬閺岋綁濮€閳藉棗鏅遍梺缁樺笒婢ц姤绂嶅宀€鐤€闁圭虎鍨遍弬鈧梻浣规灱閺呮盯宕板顑芥灁闁哄洢鍨洪悡娆撴煟閻斿搫顣奸柟鍏煎姈閵囧嫰顢曢姀銏㈩唺缂備浇椴哥敮鎺曠亽闁荤姴娲ゅΟ濠囧焵椤掍焦宕屾慨濠冩そ閹筹繝濡堕崨顔句邯闂備胶顭堥鍛存晝椤忓嫮鏆﹂柣銏㈩暯閸嬫捇鏁愭惔婵堟寜闂佽　鍋撻柤鎭掑劘娴滄粓鏌￠崘銊︾ォ婵炲皷鍓濈换婵囩節閸屾粌顣虹紓浣插亾濠㈣埖鍔栭悡娆撳级閸繂鈷旈柣锝変憾閺岋繝宕熼埡浣稿Е闂佸搫鑻粔鐑铰ㄦ笟鈧弻娑㈠箻閺夋垵鎽垫繝纰夌磿閺佽鐣烽悢纰辨晬婵﹢纭搁崬娲煟鎼达紕鐣柛搴″船鐓ら柍鍝勫暟閻滅粯淇婇妶鍛櫤闁抽攱鍨块弻娑樷攽閸曨偄濮庨梺鍝勵儏濞撮妲愰幒鏃傜＜婵鐗愰埀顒冩硶閳ь剚顔栭崰娑㈩敋瑜旈崺銉﹀緞閹邦剦娼婇梺鐐藉劚閸樻牕效濡ゅ懏鈷掑ù锝呮啞閸熺偤鏌涢弮鈧悧鐐哄Φ閹版澘绀冩い鏃囧亹椤旀垿姊哄Ч鍥х仼闁硅绻濆畷鎰版偨閸涘﹤浠┑鐐叉缁绘劙顢旈鍡欑＜闁逞屽墴瀹曟﹢鍩炴径鍝ョ泿闂備線娼ч…鍫ュ磿閺屻儱鍚归柍褜鍓熷铏规嫚閼碱剛顔夐柣銏╁灡椤ㄥ牓骞戦姀鐘闁靛繒濮烽鎺楁⒑閸濆嫷妲归柛銊╂涧琚欓柛顐犲劜閳锋垿鏌熼懖鈺佷粶濠殿喒鍋撳┑鐐茬摠缁娀宕滃☉妯滐綁骞囬悧鍫濃偓鐑芥倵濞戞顏堝礉閸涘瓨鈷戦柟鎯板Г閺嗘粓鏌涚€ｎ偅宕岄柡宀嬬節閸┾偓妞ゆ帊鑳堕々鐑芥倵閿濆骸浜為柛妯圭矙濮婇缚銇愰幒鎴滃枈闂佸憡鎸婚悷褔鎯€椤忓浂妯勯梺鍝勮嫰缁夊墎妲愰幒鎳崇喖鎳￠妶搴⑿氶梻鍌氬€稿ú銈壦囬幍顔藉床婵犻潧娲ㄧ弧鈧梺绋挎湰閸戣瀵奸埀顒勬⒒娴ｈ銇熼柛妯恒偢閺佸啴濡烽埡浣勶箓鏌涢弴銊ョ仩婵☆偅锕㈤幃褰掑箒閹烘垵顬嬪銈嗘煥濞差厼顫忛搹鍏夊亾閸︻厼顎屾繛鍏煎姍閺屾盯濡搁妷褌铏庨梺浼欑秮閺€鍗烆焽韫囨侗鏁冮柕鍫濇处濠㈡垿姊绘担鍛婃儓闁哥喓濞€瀹曟垿骞樼紒妯煎幐婵犮垼娉涢鍡涘磹閹邦厽鍙忓┑鐘插鐢盯鏌熷畡鐗堝殗闁圭厧缍婇幃鐑藉箥椤曞懎浠归梻鍌欐祰濡嫰宕搹顐ゎ洸妞ゆ帒瀚粻鐔兼煙闂傚顦︾紒鐙欏洦鐓曟い顓熷灥閺嬬喐绻涢崼婵愮吋闁诡喗顨呴埢鎾诲垂椤旂晫浜梻浣告憸閸犲骸顭囬敓鐘叉槬闁靛繆鍓濋崕鐔兼煏婵炲灝鍔ゆい鏃€甯￠弻锝嗘償閿濆棙姣勫銈庡幖閻楁捇鎮伴鍢夋棃宕ㄩ瑙勫濠电偠鎻徊鍧楀箠閹炬椿鏁嬫繝濠傚缁犻箖鏌涘▎蹇ｆШ濠⒀呮暩閳ь剝顫夊ú姗€宕濆鈧俊鐢稿箛閺夎法顔婇梺鐟邦嚟閸嬬喖鍩€椤掑澧撮柡灞稿墲瀵板嫭绻濋崟顐殼闂備礁鎼幊蹇曟崲閸曨剛鐝堕柡鍥ュ灪閸ゅ啴鏌嶉崫鍕殶闁挎稒绻冪换娑欐綇閸撗呅氬銈嗘礃閻楃娀骞冮悙瀵割浄閻庯綆鍋嗛崢鎾愁渻閵堝棛澧紒瀣笧缁牓宕橀鍡欙紲缂傚倷鐒﹂…鍥洪幘顔界厵妞ゆ梻鎳撴晶鏌ユ煙椤栨稒顥堥柡浣瑰姍瀹曞墎鎹勯悜妯荤彣闂傚倷娴囬褍顫濋敃鍌︾稏濠㈣泛鈯曢崫鍕庣喖鎮℃惔锛勪喊闂傚鍋勫ú锕傛憘鐎ｎ喖鐐婇柍瑙勫劤娴滈箖姊婚崼鐔衡姇闁哥喓鍋ら弻娑氣偓锝庡亞婢х敻鏌＄仦璇插鐎殿噮鍣ｉ崺鈧い鎺戝閸ㄥ倹绻濋棃娑氬鐎规洘鐓￠弻娑㈠焺閸愵亖濮囬梺缁樻尵閸犳牠寮婚悢鐓庣骇闁割煈鍠楅崐搴ｇ磽娴ｉ潧濡兼い顓犲厴瀵顓奸崼顐ｎ€囬梻浣告啞閹歌鐣濈粙璺ㄦ殾鐟滅増甯掗崹鍌涖亜閺冨倸浜炬繛鍫ョ畺濮婃椽宕崟顒€鍋嶉梺鎼炲妼缂嶅﹪骞忛幋锔藉亜闁稿繗鍋愰崢顏呯節閵忥絾纭鹃柣妤€妫濆畷婵嬪Χ閸℃劒绨婚梺鍝勫€圭€笛勫緞閸曨厾纾肩紓浣诡焽缁犵偤鏌熼鑽ょ煓婵☆偄鍟湁閻犱礁婀辩粔顕€鏌＄仦璇测偓婵嗙暦閻戠瓔鏁囬柣鎰緲椤ユ碍淇婇悙顏勨偓鎴﹀垂瑜版帗鏅濋柕澹嫬搴婂┑鐘绘涧椤戝棝宕戦妸鈺傗拻闁割偆鍠撻埣銉х磼椤旀寧纭鹃柍瑙勫灴閸┿儵宕卞鍓у嚬闂備浇宕甸崯鍧楀疾閻樼粯鍋樻い鏇楀亾妤犵偛娲鑸靛緞閸濄儳鍊為梻鍌欑窔濞佳囨晬韫囨稑纾兼繝濠傛噺閸犳帗绻濈喊澶岀？闁稿鍨垮畷鎰板冀椤€虫惈椤撳吋寰勬繝鍕剁幢闂備胶鎳撴晶鐣屽垝椤栫偞鍋傛繛鎴欏灪閸婂爼鏌ｉ幇閭︽澓闁搞倖鐟╅弻宥堫檨闁告挻姘ㄩ幑銏ゅ醇閵夛箑浠掑銈嗘⒒閺咁偊鎮疯ぐ鎺撶厓鐟滄粓宕滈悢鍏煎仒妞ゆ洍鍋撴鐐村笒铻栭柍褜鍓涚划濠氭晲閸℃瑧鐦堥梻鍌氱墛缁嬫帡鏁嶅鍡欑闁稿繐鍚嬬粈瀣叏婵犲偆鐓肩€规洘甯掗埢搴ㄥ箣椤撶啘婊呯磽閸屾艾鈧摜绮旈幘顔芥櫇妞ゅ繐娲﹂敍鍌炴⒒娴ｇ瓔娼愮€规洘锚閳绘柨鈽夐姀鐘茬€┑鐘绘涧濞层垺绂嶅鍫熺厸鐎广儱鍟俊鍧楁煟椤撶儐鍎戦柍褜鍓濋～澶娒洪弽褜鍤曢柛鎾茬劍瀹曞弶绻涢幋娆忕仼缂佺媴缍侀弻锝夊箛椤掑倷绮甸梺闈╃秵閸樺墽妲愰幘璇茬＜婵ɑ鐦烽姀锛勭鐎瑰壊鍠栧顔锯偓娈垮枦椤曆囧煡婢舵劕顫呴柣妯活問閸熷绻濆閿嬫緲閳ь剚鍔欏畷鎴﹀箻缂佹鍘遍梺缁樻磻缁€浣圭娴煎瓨鐓欐い鏇炴缁♀偓閻庤娲樼敮锟犲箖濞嗘垵鍨濋悷娆忓椤忕儤绻濋悽闈涗哗闁规椿浜炲濠囨嚃閳哄倸顎忛梺鎸庢礀閸婂摜绱掗埡鍛厽婵°倐鍋撻柣妤€瀚粋宥咁煥閸喓鍘搁梺鎼炲劗閺呮盯寮搁弮鍫熺厽妞ゆ挾鍋熼悞鎼佹煛瀹€鈧崰鏍偘椤曗偓瀹曞綊顢欓崣銉﹀亝闂傚倷绀侀悿鍥綖婢舵劕鍨傜憸鐗堝笒閻掑灚銇勯幒鎴姛缂佸鏁婚弻娑㈠箻鐎靛憡鍣紓渚囧枛閿曨亪寮崘顔肩＜婵炴垶甯楃€氳偐绱撻崒娆戣窗闁搞劌宕叅闁哄秲鍔嶅▍鐘绘煠绾板崬澧扮痪鎯с偢閹鏁愭惔鈥茬盎闂佽绻戦幐鎶藉蓟閿涘嫪娌紒娑橆儏閸撳爼鎮楃憴鍕闁绘牕銈搁妴浣肝旀担鐟邦€撻梺鍛婄箓鐎氼剚淇婇崶銊х瘈闁汇垽娼цⅷ闂佹悶鍔岄妶绋跨暦濞差亜鍐€妞ゆ劑鍊楅悡鎾绘⒑绾懏褰ч悹鎰枛閸┾偓妞ゆ巻鍋撻柟铏耿閵嗕礁螖閸涱厾顦板銈嗗笒閸婃悂鐛崼鐔虹瘈缁剧増蓱椤﹪鏌涢妸锔界凡妞ゎ厼娲弫鎾绘偐闊厾鐐婇梻浣瑰劤缁绘劕锕㈡潏鈺侇棜闁兼祴鏅濈壕钘壝归敐鍫殐闁绘帞鏅槐鎺楁偐闂堟稐妲愰梺鍝勭灱閸犳牠銆佸▎鎾村殥闁靛牆娲ㄩ崢顖涚節绾版ɑ顫婇柛瀣瀹曨垶顢曢敂鐣岀暢闂傚倸鍊搁…顒勫礈濮樼偨浜归柛鎰靛枟閸婂爼鏌＄仦璇插姕闁绘挻鐟﹂妵鍕籍閸屾粍鎲樺┑鐐茬墛濮婂綊濡甸崟顖ｆ晝闁挎繂娲ㄩ悿鍕倵鐟欏嫭绌跨紒缁樼箞楠炲啫鈻庨幘宕囶唽闂佸湱鍎ゅΛ蹇涘触閸涘瓨鈷掗柛灞捐壘閳ь剙鍢查湁闁搞儺鍓﹂弫瀣煛瀹ュ骸骞栫紒鎰殕閹便劌螣閹稿海銆愮紒鐐劤椤兘寮婚敐澶婄疀妞ゆ帊鐒﹂崕鎾绘煕閵夛附灏︽慨濠冩そ楠炴劖鎯旈敐鍥╂殼婵＄偑鍊х€靛矂宕瑰畷鍥у灊闁割偁鍎辩粈鍐┿亜閺冨倹娅曢柛妯绘崌閺屸剝寰勭仦鎴掓埛婵犫拃鍕垫疁閽樻繂顪冪€ｎ亝鎹ｇ痪鎯с偢閺屾洘绻涜鐎氼厼袙閸績鏀芥い鏃傘€嬮崝鐔虹磼椤曞懎鐏ｇ紒顕呭弮閹垽鎮℃惔锝呭Е婵＄偑鍊栧濠氬磻閹炬番浜滄い鎾跺仦缁屾寧銇勯敃鈧紞濠囧蓟閻旂⒈鏁婇柕濞垮劜閹兼劖顨ラ悙顏勭仾缂佺粯绋撻埀顒佺⊕钃辩紒璺哄级缁绘稓鎷犺椤╊剟鏌嶈閸忔稓寰婃繝姘；闁圭増婢橀悞鍨亜閹哄秷鍏岄柍顖涙礋閺屻劌顫濋鐐垫嚀椤劑宕熼崹顐ゆ澒婵犵妲呴崑鍕箠濮椻偓閵嗕線寮撮姀鐙€娼婇梺鐐藉劜閸撴艾危鏉堚晝纾介柛灞剧懅椤︼附銇勯幋婵囶棤闁轰緡鍣ｉ弫鎾绘偐閼碱剛鏆梻浣芥硶閸犳挻鎱ㄩ幘顔肩闁规儼濮ら悡鐔兼煛閸愩劌鈧崵寮ч埀顒傜磽娴ｉ潧濡兼い顓炲槻椤繘鎼圭憴鍕瀭闂佸憡娲﹂崜娑㈠礄閳╁啰绡€闁冲皝鍋撻柛鎰靛枛瀵澘螖閻橀潧浠滈柛鐔告尦楠炲﹪寮介鐐靛幐闂佸憡鍔︽禍椋庢閺屻儲鈷掑ù锝堟鐢盯鏌ㄩ弴妤佹珚鐎规洑鍗冲浠嬵敇閻愭妲锋繝鐢靛Т閿曘倝宕ｉ崶銊﹀劅闁靛鍎抽崐鐐烘偡濠婂嫮绠為柣鎿冨墴椤㈡绗熼崶顭戝晬闂備胶绮崝鏇㈡偤閵娿儳鏆﹂悘鐐佃檸濞堜粙鏌ｉ幇顓熺稇婵炴惌鍠氶埀顒侇問閸ｎ噣宕抽敐鍛殾闁圭儤顨呯壕鍏间繆椤栨碍鎯堟い顐㈡搐閳规垿顢欑涵閿嬫暰濠碉紕鍋犲Λ鍕偩閻戠瓔鏁冮柨鏇楀亾缂佲偓鐎ｎ偁浜滈柟鍝勭Ф閸斿秹鎮楀顒傦紞缂佽鲸鎹囧畷鎺戔枎閹搭厽袦婵＄偑鍊栭崹闈浳涘┑瀣祦闁硅揪绠戦悙濠冦亜閹哄棗浜鹃梺鍝勫閸庣敻寮诲鍫闂佸憡鎸诲畝鍛婁繆閻㈢绀嬫い鏍ㄦ皑椤斿﹪姊虹憴鍕剹闁搞劎澧楅幈銊モ槈濮樿京锛濇繛杈剧悼閺屽宕楀畝鍕厱闊洦妫戦懓璺ㄢ偓娈垮枦椤曆囧煡婢舵劕顫呴柣妯诲墯濡喖姊洪懡銈呅ｅù婊€绮欏畷婵囨償閵娿儳顦銈嗙墱閸嬬偤鍩涢幋鐘电＜妞ゆ牗绋掔粈鍐煛婢跺﹦绉洪柡灞剧〒閳ь剨缍嗛崑鍛焊椤撶喆浜滄い蹇撳閺嗭絽鈹戦垾宕囧煟鐎规洖宕灃闁告劦浜濋崯鎵磽閸屾艾鈧绮堟笟鈧幃姗€宕奸妷銉у姦濡炪倖甯婇悞锕傛倶闁秵鐓涢悗锝庡亝閳锋劗绱掔紒妯肩畺缂佺粯绻堝畷鎺戭潩闂傚绀夊┑鐘垫暩閸嬫盯鎮ч崨顖氬灊婵炲棙鎸搁拑鐔兼煥濠靛棭妲哥紒鐘崇⊕閵囧嫰骞掑鍫敼闂佸搫顑嗛悷銉╁煘閹达箑鐓￠柛鈩冾殘娴犳岸姊虹粙娆惧剱闁瑰摜绮粚杈ㄧ節閸ヮ灛褔鏌涢妷顔句虎闁靛鏅滈悡鏇㈡倵閿濆骸澧ù鐘讳憾閺岀喖顢欓妸銉ユ偐闁哄啫鐗嗗婵囥亜閹捐泛顎岄柛鐐垫暬濮婄粯鎷呴崨濠傛殘缂備礁顑嗙敮鎺椻€﹂崶褉鏋庨柟閭﹀墻閸ゃ倝姊虹紒姗嗙劷缂侇噮鍨堕幃陇绠涢幙鍐數闁荤姴娲犻埀顒€纾禒鈺呮煟鎼淬垹鍤柛鐘虫皑閸掓帡寮崼顐ｆ櫔闂侀€炲苯澧い顐㈢箲缁绘繂顫濋鍌︾床婵犳鍠楅敃鈺呭礂濮椻偓瀹曟垿骞橀幖顓熜ч柟鑹版彧缁插潡鎮為崗鑲╃閺夊牆澧介崚鐗堢節閳ь剟鏌嗗鍡椾户闁荤娀缂氶妴鈧柡鈧禒瀣厽婵☆垰鎼痪褔鏌熼崗鐓庡闁汇儺浜獮鍡氼檨闁绘挸銈搁弻锛勪沪閸撗€妲堥梺瀹犳椤﹂潧鐣烽敓鐘冲€烽柛蹇撴憸閺侀箖姊虹拠鍙夊攭妞ゎ偄顦叅婵せ鍋撻柟顕嗙節閺佹捇鎮╅懠鑸垫啺婵犵數鍋為崹顖炲垂閸︻厾涓嶆繛鎴欏灪閳锋帡鏌涢銈呮灁闁愁垱娲熼弻锝堢疀閹剧紟褎鎱?*/}
                      <div className="flex flex-col gap-[3px] w-full overflow-hidden items-center">
                          {dayTodos.map(t => {
                              const colorStyles = TODO_COLOR_STYLES[getTodoColor(t.color)];
                              return (
                                <div key={t.id} className={`w-11/12 truncate rounded-full px-2 py-1 text-center text-[10px] leading-tight transition-all ${t.completed ? colorStyles.calendarDone : colorStyles.calendar}`}>
                                    {t.text}
                                </div>
                              );
                          })}
                      </div>
                      
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Countdowns Card */}
            <div className="surface-card flex flex-1 flex-col rounded-[2rem] p-6 md:p-7">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="editorial-kicker mb-2">Milestones</p>
                  <h3 className="text-lg font-bold text-slate-900">倒计时</h3>
                </div>
                <div className="flex gap-2">
                  <input className="w-24 rounded-full border border-[rgba(148,163,184,0.18)] bg-white/80 px-3 py-1.5 text-xs outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100" placeholder="标题" value={newCountdownTitle} onChange={e => setNewCountdownTitle(e.target.value)} />
                  <input type="date" className="w-8 cursor-pointer rounded-full border border-[rgba(148,163,184,0.18)] bg-white/80 px-2 py-1.5 text-xs text-transparent outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100" style={{color:'transparent'}} value={newCountdownDate} onChange={e => setNewCountdownDate(e.target.value)} title="选择日期" />
                  <button onClick={handleAddCountdownWithAI} className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 font-bold text-white transition hover:-translate-y-0.5 hover:bg-slate-800">+</button>
                </div>
              </div>
              
              {isBrowserReady && (
                  <Droppable droppableId="countdowns" type="COUNTDOWN">
                      {(provided) => (
                          <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-5">
                              {countdowns.map((c, index) => {
                                  const { days, progress, isPast } = getCountdownInfo(c.target_date, c.inserted_at);
                                  return (
                                      <Draggable key={c.id} draggableId={c.id} index={index}>
                                          {(provided) => (
                                              <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps} className="group relative cursor-grab rounded-[1.5rem] border border-[rgba(148,163,184,0.14)] bg-white/75 px-4 py-4 transition hover:-translate-y-0.5 hover:border-[rgba(148,163,184,0.24)] hover:shadow-[0_18px_34px_rgba(148,163,184,0.16)] active:cursor-grabbing">
                                                  <div className="mb-2 flex items-baseline justify-between">
                                                      <div className="text-base font-bold text-slate-900">
                                                          {editTarget?.id === c.id && editTarget?.type === 'COUNTDOWN' ? renderEditInput() : ( <span onDoubleClick={() => startEdit(c.id, c.title, 'COUNTDOWN')} className="cursor-text">{c.title}</span> )}
                                                      </div>
                                                      <div className="text-right">
                                                          <span className={`font-mono text-xl font-bold ${isPast ? "text-slate-500" : "text-slate-900"}`}>{days}</span>
                                                          <span className="text-xs font-medium text-slate-400 ml-1">{isPast ? "已过" : "剩余"}</span>
                                                      </div>
                                                  </div>
                                                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                                                      <div className={`h-full rounded-full transition-all duration-1000 ${isPast ? "bg-slate-300" : "bg-blue-400"}`} style={{width: `${progress}%`}}></div>
                                                  </div>
                                                  <button onClick={(e) => {e.stopPropagation(); deleteCountdown(c.id)}} className="absolute right-4 top-3 flex h-7 w-7 items-center justify-center rounded-full text-slate-300 opacity-0 transition hover:bg-red-50 hover:text-red-500 group-hover:opacity-100" onPointerDown={e => e.stopPropagation()}><svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                                              </div>
                                          )}
                                      </Draggable>
                                  )
                              })}
                              {provided.placeholder}
                          </div>
                      )}
                  </Droppable>
              )}
            </div>
          </div>

          {/* --- Middle Column: Todos & Memos --- */}
          <div className="flex flex-col gap-6 h-full">
            {/* Todos Card */}
            <div className="surface-card flex max-h-[500px] flex-1 flex-col rounded-[2rem] p-6 md:p-7">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="font-bold text-lg text-slate-800">{format(new Date(selectedDay), "M/d", { locale: zhCN })} 待办事项</h3>
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleClearAutoSchedule}
                    disabled={isAutoScheduling || isClearingAutoSchedule}
                    className={`shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                      isAutoScheduling || isClearingAutoSchedule
                        ? "cursor-not-allowed bg-slate-200 text-slate-500"
                        : "bg-rose-50 text-rose-600 hover:bg-rose-100"
                    }`}
                  >
                    {isClearingAutoSchedule ? "清空中..." : "清空排课"}
                  </button>
                  <button
                    type="button"
                    onClick={handleAutoScheduleMonthVideos}
                    disabled={isAutoScheduling || isClearingAutoSchedule}
                    className={`shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                      isAutoScheduling || isClearingAutoSchedule
                        ? "cursor-not-allowed bg-slate-200 text-slate-500"
                        : "bg-[#EEF4FF] text-[#2E5BFF] hover:bg-[#E2ECFF]"
                    }`}
                  >
                    {isAutoScheduling ? "排课中..." : "一键排完全部视频课"}
                  </button>
                </div>
              </div>
              
              <div className="mb-5 space-y-3">
                <div className="flex gap-2">
                  <input className="flex-1 rounded-full border border-[rgba(148,163,184,0.18)] bg-white/80 px-4 py-2.5 text-sm outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100" placeholder="添加待办" value={newTodoText} onChange={e => setNewTodoText(e.target.value)} onKeyDown={e => e.key === "Enter" && handleAddTodoWithAI()} />
                  <button onClick={handleAddTodoWithAI} className="rounded-full bg-slate-900 px-5 py-2.5 text-sm text-white transition hover:-translate-y-0.5 hover:bg-slate-800">添加</button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-slate-500">颜色</span>
                  {TODO_COLOR_OPTIONS.map((option) => {
                    const colorStyles = TODO_COLOR_STYLES[option.value];
                    const isActive = newTodoColor === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        title={option.description}
                        onClick={() => setNewTodoColor(option.value)}
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${isActive ? colorStyles.pickerActive : colorStyles.picker}`}
                      >
                        <span className={`h-2.5 w-2.5 rounded-full ${colorStyles.dot}`} />
                        <span>{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1 overflow-y-auto custom-scrollbar pr-1 flex-1">
                  {isBrowserReady && (
                      <Droppable droppableId="active-todos" type="TODO">
                          {(provided) => (
                              <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-1">
                                  {activeTodos.map((t, index) => (
                                      <Draggable key={t.id} draggableId={t.id} index={index}>
                                          {(provided, snapshot) => {
                                              const colorStyles = TODO_COLOR_STYLES[getTodoColor(t.color)];
                                              return (
                                              <div ref={provided.innerRef} {...provided.draggableProps} className={`group flex items-center rounded-[1.25rem] border border-transparent p-3 transition-all ${snapshot.isDragging ? "rotate-1 border-[rgba(148,163,184,0.18)] bg-white shadow-[0_24px_40px_rgba(148,163,184,0.22)]" : "hover:border-[rgba(148,163,184,0.18)] hover:bg-white/80"}`}>
                                                  <div {...provided.dragHandleProps} className="mr-2 cursor-grab opacity-0 transition group-hover:opacity-40"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" /></svg></div>
                                                  <div className="flex items-center gap-3 flex-1">
                                                      <div className="w-4 h-4 rounded border border-slate-300 hover:border-black cursor-pointer flex-shrink-0" onClick={() => handleToggleTodoWithAI(t)} />
                                                      {editTarget?.id === t.id && editTarget?.type === 'TODO' ? renderEditInput() : (
                                                        <div className="flex min-w-0 items-center gap-2 w-full">
                                                          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${colorStyles.dot}`} />
                                                          <span onDoubleClick={() => startEdit(t.id, t.text, 'TODO')} className="min-w-0 flex-1 cursor-text truncate text-sm font-medium text-slate-800 select-none">{t.text}</span>
                                                          {t.is_auto_scheduled && <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-600">排课</span>}
                                                        </div>
                                                      )}
                                                  </div>
                                                  <button onClick={() => deleteTodo(t)} className="flex h-8 w-8 items-center justify-center rounded-full text-slate-300 opacity-0 transition hover:bg-red-50 hover:text-red-400 group-hover:opacity-100"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                                              </div>
                                          )}}
                                      </Draggable>
                                  ))}
                                  {provided.placeholder}
                              </div>
                          )}
                      </Droppable>
                  )}
                  {completedTodos.length > 0 && <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                      {completedTodos.map(t => {
                          const colorStyles = TODO_COLOR_STYLES[getTodoColor(t.color)];
                          return (
                          <div key={t.id} className="flex items-center rounded-[1.1rem] border border-transparent p-3 opacity-60 transition-all hover:border-[rgba(148,163,184,0.14)] hover:bg-white/70 hover:opacity-90">
                              <div className="flex items-center gap-3 flex-1">
                                  <div className="w-4 h-4 rounded border-none bg-slate-200 flex items-center justify-center cursor-pointer" onClick={() => toggleTodo(t)}><svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg></div>
                                  <div className="flex min-w-0 items-center gap-2">
                                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${colorStyles.dot}`} />
                                    <span className="text-sm font-medium text-slate-500 line-through truncate">{t.text}</span>
                                    {t.is_auto_scheduled && <span className="shrink-0 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-500">排课</span>}
                                  </div>
                              </div>
                              <button onClick={() => deleteTodo(t)} className="flex h-8 w-8 items-center justify-center rounded-full text-slate-300 transition hover:bg-red-50 hover:text-red-400"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                          </div>
                      )})}
                  </div>}
              </div>
            </div>

            {/* Memos Card */}
            <div className="surface-card flex min-h-[320px] max-h-[500px] flex-col overflow-hidden rounded-[2rem] p-6 md:p-7">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="editorial-kicker mb-2">Notes</p>
                  <h3 className="text-lg font-bold text-slate-900">备忘录</h3>
                </div>
                <span className="text-xs text-slate-400">
                  {memoSaveState === "saving" ? "保存中..." : memoSaveState === "error" ? "保存失败" : memoSaveState === "saved" ? "已保存" : "自动保存"}
                </span>
              </div>
              <div className="surface-card-muted flex-1 min-h-0 rounded-[1.75rem] p-3">
                <div ref={memoEditorShellRef} className="relative h-full min-h-0 overflow-hidden rounded-[1.5rem] bg-white px-5 py-4 shadow-inner shadow-slate-200/70">
                  {memoToolbar.visible && (
                    <div
                      ref={memoToolbarRef}
                      className="absolute z-20 flex items-center gap-1 rounded-2xl border border-slate-200 bg-white/95 px-2 py-2 shadow-lg shadow-slate-200/70 backdrop-blur"
                      style={{ top: memoToolbar.top, left: memoToolbar.left }}
                    >
                      {MEMO_TOOLBAR_BUTTONS.map((button) => (
                        <button
                          key={button.key}
                          type="button"
                          onMouseDown={(event) => {
                            event.preventDefault();
                            applyMemoFormat(button.command, button.value);
                          }}
                          className="rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-800"
                        >
                          {button.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onMouseDown={(event) => {
                          event.preventDefault();
                          clearMemoFormat();
                        }}
                        className="rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                      >
                        清除
                      </button>
                    </div>
                  )}
                  {!memoDraft && (
                    <div className="pointer-events-none absolute inset-x-5 top-4 whitespace-pre-line text-sm leading-7 text-slate-300">
                      {"在这里随意记录想法、计划、灵感。\n\n支持直接换行。选中文字后右键可打开格式工具。"}
                    </div>
                  )}
                  <div
                    ref={memoEditorRef}
                    contentEditable
                    suppressContentEditableWarning
                    className="h-full min-h-[220px] max-h-full overflow-y-auto pr-1 text-sm leading-7 text-slate-700 outline-none custom-scrollbar [&_blockquote]:border-l-2 [&_blockquote]:border-slate-200 [&_blockquote]:pl-4 [&_h3]:mb-3 [&_h3]:mt-4 [&_h3]:text-base [&_h3]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_ol]:ml-5 [&_ol]:list-decimal [&_p]:min-h-[1.75rem] [&_p]:whitespace-pre-wrap [&_strong]:font-semibold [&_ul]:ml-1"
                    onInput={syncMemoDraftFromEditor}
                    onBlur={syncMemoDraftFromEditor}
                    onContextMenu={(event) => {
                      const opened = openMemoToolbarAtSelection(event.clientX, event.clientY);
                      if (opened) event.preventDefault();
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col h-full">
            <DailySchedule
              userId={session.user.id}
              date={selectedDay}
              refreshToken={scheduleRefreshToken}
              onToggleLinkedCompletion={handleScheduleItemCompletionChange}
            />
          </div>
        </div>

        {/* --- Bottom Row: Board --- */}
        <section className="mx-auto w-full max-w-[1400px] pb-10 pt-2">
          <div className="surface-card rounded-[2rem] p-6 md:p-7">
              <header className="flex items-center gap-3 mb-6">
                  <div>
                    <p className="editorial-kicker mb-2">Roadmap</p>
                    <h2 className="text-xl font-bold text-slate-900">长期看板</h2>
                  </div>
                  <span className="text-sm font-medium text-slate-400">项目进度</span>
              </header>
              {isBrowserReady && (
                  <Droppable droppableId="board" type="BOARD_COLUMN" direction="horizontal">
                      {(provided) => (
                          <div {...provided.droppableProps} ref={provided.innerRef} className="custom-scrollbar flex min-h-[300px] items-start gap-4 overflow-x-auto pb-4">
                              {boardColumns.map((col, index) => {
                                  const items = groupedBoardItems.get(col.id) || [];
                                  const stats = boardColumnStats.get(col.id) || { total: 0, completed: 0, pending: 0 };
                                  const projection = monthlyProjectionStats.get(col.id) || { scheduledThisMonth: 0, expectedRemaining: stats.pending };
                                  const progressPercent = stats.total === 0 ? 0 : (stats.completed / stats.total) * 100;
                                  return (
                                      <Draggable key={col.id} draggableId={col.id} index={index}>
                                          {(provided) => (
                                              <div ref={provided.innerRef} {...provided.draggableProps} className="surface-card-muted flex max-h-[400px] min-w-[260px] w-[260px] flex-col rounded-[1.75rem]">
                                                  <div {...provided.dragHandleProps} className="flex cursor-grab items-start justify-between gap-3 p-4 pb-3 active:cursor-grabbing">
                                                      <div className="min-w-0 flex-1">
                                                          <h3 className="text-sm font-bold text-slate-800">{editTarget?.id === col.id && editTarget?.type === 'COL' ? renderEditInput() : ( <span onDoubleClick={() => startEdit(col.id, col.title, 'COL')} className="cursor-text">{col.title}</span> )}</h3>
                                                          <div className="mt-3 rounded-[1.25rem] border border-white/80 bg-white/85 px-3 py-2 shadow-sm">
                                                              <div className="flex items-baseline justify-between gap-3">
                                                                  <span className="text-[11px] font-medium text-slate-500">完成进度</span>
                                                                  <span className="text-sm font-bold text-slate-700">{stats.completed}/{stats.total}</span>
                                                              </div>
                                                              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                                                                  <div
                                                                      className="h-full rounded-full bg-slate-700 transition-all duration-300"
                                                                      style={{ width: `${progressPercent}%` }}
                                                                  />
                                                              </div>
                                                              <div className="mt-2 flex items-center justify-between text-[11px] font-medium">
                                                                  <span className="text-emerald-600">已完成 {stats.completed}</span>
                                                                  <span className="text-amber-600">未完成 {stats.pending}</span>
                                                              </div>
                                                              <div className="mt-2 rounded-[1rem] bg-slate-50 px-2.5 py-2 text-[11px] text-slate-500">
                                                                  <div className="flex items-center justify-between gap-3">
                                                                      <span>本月预计学习 {projection.scheduledThisMonth} 节</span>
                                                                      <span className="font-semibold text-slate-700">月底预计剩余 {projection.expectedRemaining} 节</span>
                                                                  </div>
                                                              </div>
                                                          </div>
                                                      </div>
                                                      <button onClick={() => deleteBoardColumn(col.id)} className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-full text-slate-300 transition hover:bg-red-50 hover:text-red-400"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                                                  </div>
                                                  <Droppable droppableId={col.id} type="BOARD_ITEM">
                                                      {(provided) => (
                                                          <div {...provided.droppableProps} ref={provided.innerRef} className="custom-scrollbar min-h-[50px] flex-1 space-y-2 overflow-y-auto p-3">
                                                              {items.map((item, idx) => (
                                                                  <Draggable key={item.id} draggableId={item.id} index={idx}>
                                                                      {(provided) => (
                                                                          <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps} className={`group flex cursor-grab items-start gap-2 rounded-[1rem] border border-slate-100 bg-white px-3 py-3 shadow-sm transition-all active:cursor-grabbing ${item.completed ? "opacity-60" : "hover:-translate-y-0.5 hover:shadow-[0_14px_28px_rgba(148,163,184,0.16)]"}`}>
                                                                              <div onClick={() => handleToggleBoardItemWithAI(item)} className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center cursor-pointer flex-shrink-0 ${item.completed ? "bg-slate-200 border-slate-200" : "border-slate-300"}`}>{item.completed && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}</div>
                                                                              <span className={`text-xs leading-tight break-all flex-1 ${item.completed ? "text-slate-400 line-through" : "text-slate-700 font-medium"}`}>{editTarget?.id === item.id && editTarget?.type === 'ITEM' ? renderEditInput() : ( <span onDoubleClick={() => startEdit(item.id, item.content, 'ITEM')} className="cursor-text block w-full">{item.content}</span> )}</span>
                                                                              <button onClick={() => deleteBoardItem(item.id)} className="flex h-7 w-7 items-center justify-center rounded-full text-slate-300 opacity-0 transition hover:bg-red-50 hover:text-red-400 group-hover:opacity-100"><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                                                                          </div>
                                                                      )}
                                                                  </Draggable>
                                                              ))}
                                                              {provided.placeholder}
                                                          </div>
                                                      )}
                                                  </Droppable>
                                                  <div className="flex gap-2 border-t border-slate-100 p-3">
                                                      <input className="flex-1 rounded-full border border-[rgba(148,163,184,0.18)] bg-white/90 px-3 py-2 text-xs outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 placeholder-slate-400" placeholder="添加任务" value={newItemText[col.id] || ""} onChange={e => setNewItemText({...newItemText, [col.id]: e.target.value})} onKeyDown={e => e.key === "Enter" && addBoardItem(col.id)} />
                                                  </div>
                                              </div>
                                          )}
                                      </Draggable>
                                  );
                              })}
                              {provided.placeholder}
                              <div className="flex h-[56px] min-w-[260px] items-center justify-center gap-2 rounded-[1.75rem] border border-dashed border-slate-300 bg-white/60 p-2 transition-all hover:border-slate-400 hover:bg-white/80 group">
                                  <input className="w-full bg-transparent px-3 text-sm font-medium text-slate-700 outline-none placeholder-slate-400" placeholder="+ 新建列" value={newColumnTitle} onChange={e => setNewColumnTitle(e.target.value)} onKeyDown={e => e.key === "Enter" && addBoardColumn()} />
                              </div>
                          </div>
                      )}
                  </Droppable>
              )}
          </div>
        </section>
        {toast && (
          <div className="fixed bottom-6 right-6 z-50">
            <div
              className={`rounded-[1.25rem] px-4 py-3 text-sm font-medium shadow-xl backdrop-blur ${
                toast.tone === "success"
                  ? "bg-slate-900 text-white"
                  : "border border-red-100 bg-red-50 text-red-600"
              }`}
            >
              {toast.message}
            </div>
          </div>
        )}
      </main>
    </div>
    </DragDropContext>
  );
}




