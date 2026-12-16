"use strict";

const screen = document.querySelector("#screen");
const modal = document.querySelector("#sheet");
const sheet = document.querySelector("#sheet-content");
const notice = document.querySelector("#notice");
const storageKey = "kindred-class-preview-v2";
const photos = {maya:0, theo:3, casey:2, jules:4, riley:1, devon:5};
const routes = ["home", "discover", "connections", "you"];
const topicQuestions = {
  outdoors: "What trail or outdoor spot would you choose for a first date?",
  cooking: "What would you enjoy cooking with someone on a slow Sunday?",
  "live music": "If you could pick one small live show for a first date, who would play?",
  "visual art": "Which exhibit or piece of art would you want to see together?"
};
let catalog, introductions, user, currentSheet = "", conversation = [], suggestedTopic = "", spoken = false;
let voiceAvailable = Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance);

function esc(value) {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function btn(label, action, style="", data="") {
  return '<button type="button" data-action="'+action+'" class="btn '+style+'" '+data+'>'+esc(label)+'</button>';
}
function link(label, route, style="") {
  return '<a class="btn '+style+'" href="#'+route+'">'+esc(label)+'</a>';
}
function textButton(label, action, data="") {
  return '<button type="button" class="link-button" data-action="'+action+'" '+data+'>'+esc(label)+'</button>';
}
function profile() { return catalog.profiles.find(p=>p.id===user.profile); }
function settings() { return user.profiles[user.profile]; }
function plan() { return settings().family; }
function familyLabel(key) { return catalog.requirements.find(option=>option.id===key).label; }
function pool() { return introductions[user.profile][plan()]; }
function selection() { return catalog.cases[user.profile][plan()]; }
function card() {
  const s=settings();
  return pool().find(m=>!s.passed.includes(m.name) && !s.liked.includes(m.name) && !s.saved.includes(m.name));
}
function activeRoute() { const r=location.hash.slice(1);return routes.includes(r)?r:"home"; }
function announce(text) { notice.textContent=text; }
function store() {
  try { localStorage.setItem(storageKey,JSON.stringify(user)); } catch {}
}
function recover() {
  let previous={};
  try { previous=JSON.parse(localStorage.getItem(storageKey))||{}; } catch {}
  const ids = catalog.profiles.map(p=>p.id), names = catalog.profiles.map(p=>p.name);
  const validPlan=key=>catalog.requirements.some(r=>r.id===key);
  user={profile:ids.includes(previous.profile)?previous.profile:catalog.default_profile, profiles:{}};
  for (const p of catalog.profiles) {
    const prior=previous.profiles?.[p.id]||{};
    const keep=key=>Array.isArray(prior[key])?[...new Set(prior[key].filter(n=>names.includes(n)&&n!==p.name))]:[];
    user.profiles[p.id]={family:validPlan(prior.family)?prior.family:p.default_requirement,
      topic:Object.hasOwn(topicQuestions,prior.topic)?prior.topic:"", liked:keep("liked"), saved:keep("saved"), passed:keep("passed")};
  }
}
function home() {
  return '<section class="hero"><div><h1>Hi, nice to meet you.</h1><p>I’m Kindred. I can help you build your profile and figure out what matters to you in a match. Want to get started?</p><div class="actions">'+
    (voiceAvailable?btn("Talk to Kindred","talk","primary"):"")+btn("Message Kindred","chat",voiceAvailable?"light":"primary")+link("Explore introductions","discover","ghost")+
    '</div></div></section><div class="home-cards"><article class="home-card"><h2>My profile</h2><p>Choose a preview profile and tell Kindred what matters to you.</p>'+
    link("Edit profile","you")+'</article><article class="home-card"><h2>What Kindred remembers</h2><p>Choose what your matchmaker remembers for next time.</p>'+
    btn("Review memory","memory")+'</article></div>';
}
function pageHead(title,summary) {
  return '<header class="page-head"><div><h1>'+title+'</h1><p>'+esc(summary)+'</p></div></header>';
}
function quoteLines(match) {
  return match.evidence.map(line=>{
    const end=line.indexOf(': "');
    return end<0?{name:"",quote:line}:{name:line.slice(0,end),quote:line.slice(end+3,-1)};
  });
}
function profileFacts(p) {
  const match=p.about.match(/^(\d+) years old\. Looking for (.*?)\. /);
  return match?{age:match[1],goal:match[2]}:{age:"",goal:p.about};
}
function discover() {
  const me=profile(), choice=card(), s=settings(), count=selection().eligible_count;
  let html='<section class="content">'+pageHead("Your introductions","These preview profiles are fictional.")+
    '<div class="toolbar"><p>Introducing people to <strong>'+esc(me.name)+'</strong> · '+esc(familyLabel(plan()))+'</p><div class="actions">'+
    '<a class="link-button" href="#you">Edit preferences</a>'+textButton("Saved for later","saved")+
    (s.passed.length?textButton("Undo last pass","undo"):"")+'</div></div>';
  if (!choice) {
    let title=count?"You’ve seen these introductions.":"No introduction right now.";
    let body=count?"Your choices for these profiles are in Connections and Saved for later.":"Nobody in this preview meets both people’s relationship and family-plan requirements. For example, Theo wants a partner who wants children.";
    if (!count && user.profile!=="maya") body="Nobody in this preview meets both people’s relationship and family-plan requirements.";
    return html+'<article class="empty-card"><h2>'+title+'</h2><p>'+body+'</p><div class="actions">'+link("Edit preferences","you","primary")+
      (count?link("View connections","connections"):btn("See the requirements","why-empty","subtle"))+'</div></article></section>';
  }
  const other=catalog.profiles.find(p=>p.name===choice.name), facts=profileFacts(other);
  const quotes=quoteLines(choice);
  const words=quotes.find(q=>q.name===other.name)?.quote||"";
  const i=photos[other.id];
  const picture=window.KINDRED_OFFLINE?.portraits?.[i] || "./portrait-"+i+".jpg";
  return html+'<article class="folio"><div class="folio-head"><div class="portrait-wrap"><img src="'+esc(picture)+'" alt="Illustrative portrait for '+esc(other.name)+'"></div>'+
    '<div class="folio-info"><h2 class="folio-name">'+esc(other.name)+' <span>'+esc(facts.age)+'</span></h2><p class="intent">Looking for '+esc(facts.goal)+'</p>'+
    '<p class="meta">'+esc(familyLabel(other.default_requirement))+'</p></div></div>'+
    '<section class="story"><h3>Something about me</h3><p class="feature-quote">“'+esc(words)+'”</p></section>'+
    '<div class="folio-detail"><div><h3>Why Kindred introduced you</h3><p>'+esc(choice.introduction)+'</p></div><div><h3>A conversation starter</h3><p>'+esc(choice.question)+'</p></div></div>'+
    '<div class="actions bottom-actions">'+btn("Interested","interested","primary")+btn("Pass","pass","subtle")+btn("Save for later","save","subtle")+textButton("Ask Kindred about this match","ask")+'</div></article></section>';
}
function listEntries(list,action,label) {
  return list.map(n=>'<div class="list-row"><b class="row-name">'+esc(n)+'</b>'+textButton(label,action,'data-name="'+esc(n)+'"')+'</div>').join("");
}
function connections() {
  const s=settings();
  let html='<section class="content">'+pageHead("Connections","Previewing as "+profile().name+".");
  if (!s.liked.length) html+='<article class="empty-card"><h2>Your conversations start here</h2><p>When two people both choose to connect, they can send a first message. Here you can keep track of the fictional introductions you’re interested in.</p>'+link("Explore introductions","discover","primary")+'</article>';
  else html+='<article class="connection-card"><h2>People you’re interested in</h2><p class="subtext">Your choices for this fictional profile are saved on this device.</p>'+listEntries(s.liked,"remove-like","Remove interest")+'</article>';
  if (s.saved.length) html+='<section class="list-block"><h2>Saved for later</h2>'+listEntries(s.saved,"unsave","Return to introductions")+'</section>';
  return html+'</section>';
}
function options(rows,value,label) {
  return rows.map(o=>'<option value="'+esc(o.id)+'"'+(o.id===value?' selected':'')+'>'+esc(o[label])+'</option>').join("");
}
function you() {
  const p=profile();
  return '<section class="content">'+pageHead("Your space","Set the preferences Kindred uses for your introductions.")+
    '<article class="form-card"><h2>My profile</h2><p>Explore the demo with one of six fictional adults.</p><div class="form-grid"><div><label for="profile">Preview profile</label><select id="profile">'+options(catalog.profiles,user.profile,"name")+
    '</select></div><div><label for="family">My family plan</label><select id="family" aria-describedby="family-help">'+options(catalog.requirements,plan(),"label")+
    '</select></div></div><p class="subtext" id="family-help">This is '+esc(p.name)+'’s own answer. A change also affects who would choose an introduction with '+esc(p.name)+'.</p>'+
    '<div class="actions">'+link("See my introductions","discover","primary")+btn("Review memory","memory","subtle")+'</div></article></section>';
}
function render() {
  if (!catalog || !introductions || !user) return;
  const route=activeRoute();
  for(const a of document.querySelectorAll("#navigation a")) {
    if(a.hash==="#"+route) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current");
  }
  screen.innerHTML=({home,discover,connections,you})[route]();
  document.title="Kindred · "+({home:"Home",discover:"Discover",connections:"Connections",you:"You"})[route];
}
function dialogBody(title,markup) {
  sheet.innerHTML='<section class="sheet-inner"><div class="sheet-top"><h2 id="sheet-title">'+esc(title)+'</h2><button class="close-btn" type="button" data-action="close" aria-label="Close dialog">×</button></div>'+markup+'</section>';
  if (!modal.open) modal.showModal();
}
function memory() {
  currentSheet="memory";
  const s=settings();
  dialogBody("What Kindred remembers",'<p>For '+esc(profile().name)+' on this device</p><div class="list-row"><strong>Family plan</strong><span>'+esc(familyLabel(plan()))+'</span></div>'+
    '<div class="list-row"><strong>Remembered interest</strong><span>'+esc(s.topic||"None saved")+'</span></div><div class="choices">'+
    btn("Edit profile","edit","primary")+(s.topic?btn("Forget interest","forget"):"")+'</div>');
}
function chatView() {
  currentSheet="chat";
  const items=conversation.map(m=>'<div class="bubble'+(m.me?' me':'')+'"><b>'+(m.me?'You':'Kindred')+'</b>'+esc(m.text)+'</div>').join("");
  const info=spoken?"Choose a reply or type below. Kindred reads its replies aloud when a browser voice is available.":"Type a hobby or choose a question. This guided preview uses a small activity classifier.";
  dialogBody(spoken?"Talk to Kindred":"Message Kindred",'<p>'+info+'</p><div class="conversation" id="thread" role="log" aria-label="Conversation" aria-live="polite">'+items+'</div>'+
    '<form id="composer" class="composer"><label class="sr" for="activity">Your reply</label><input type="text" id="activity" maxlength="350" autocomplete="off" placeholder="What do you like to do?"><button class="btn primary" type="submit">Send</button></form>'+
    '<div class="choices">'+(suggestedTopic?btn("Remember this interest","remember","subtle"):"")+btn("Why this introduction?","explain","subtle")+btn("Explore introductions","explore","subtle")+'</div>');
  const thread=sheet.querySelector("#thread");
  thread.scrollTop=thread.scrollHeight;
}
function speech(text) {
  if (!spoken || !voiceAvailable) return;
  try {
    window.speechSynthesis.cancel();
    const utterance=new SpeechSynthesisUtterance(text);
    utterance.lang="en-US";window.speechSynthesis.speak(utterance);
  } catch {}
}
function answer(text) {
  conversation.push({me:false,text});
  chatView();speech(text);
}
function startChat(useVoice=false,match=false) {
  spoken=useVoice;
  suggestedTopic="";conversation=[];
  const current=card();
  if(match&&current) {
    conversation.push({me:true,text:"Why did you introduce me to "+current.name+"?"});
    answer(current.introduction+" "+current.evidence.join(" "));
  } else answer("Hi, I’m Kindred. We’re trying "+profile().name+"’s fictional profile. What would a good Saturday look like for you?");
}
function closeModal() { if(modal.open) modal.close(); }
function showSaved() {
  currentSheet="saved";
  const saved=settings().saved;
  dialogBody("Saved for later",saved.length?listEntries(saved,"unsave","Return to introductions"):'<p>When a profile catches your eye, choose Save for later to find it here.</p>');
}
function changeChoice(key,removeName) {
  const list=settings()[key];
  if(removeName) {
    const index=list.indexOf(removeName);
    if(index>=0)list.splice(index,1);
  } else {
    const current=card();
    if(current && !list.includes(current.name))list.push(current.name);
  }
  store();render();
}
function about() {
  currentSheet="about";
  dialogBody("About this project",'<p>Kindred checks relationship goals and family plans in both directions. A Python naïve Bayes model trained on 32 labeled activity phrases helps rank eligible introductions and find a conversation starter. This preview uses six fictional adult profiles.</p>'+
    '<p>Discover uses the ranked results exported from Python. Message Kindred runs the same topic model in your browser to recognize interests you type. Only an interest you choose to remember is saved for your profile.</p>'+
    '<div class="choices"><a class="btn primary" href="https://colab.research.google.com/github/Ochirtbilguun/wa-ev-data/blob/kindred-final/kindred_introductions.ipynb" target="_blank" rel="noopener">Open Python notebook</a>'+
    '<a class="btn" href="https://github.com/Ochirtbilguun/wa-ev-data/tree/kindred-final" target="_blank" rel="noopener">View source</a></div>');
}
function act(button) {
  const action=button.dataset.action;
  if(action==="about") {about();return;}
  if(action==="close") {closeModal();return;}
  if(!user)return;
  if(action==="chat"||action==="talk"||action==="ask") {startChat(action==="talk",action==="ask");return;}
  if(action==="memory") {memory();return;}
  if(action==="pass"||action==="save"||action==="interested") {
    const current=card();
    if(!current)return;
    const map={pass:["passed","Passed on "],save:["saved","Saved "],interested:["liked","Marked interest in "]};
    const [key,msg]=map[action];changeChoice(key);announce(msg+current.name+".");return;
  }
  if(action==="undo") {settings().passed.pop();store();render();announce("Last pass undone.");return;}
  if(action==="remove-like") {changeChoice("liked",button.dataset.name);announce("Interest removed.");return;}
  if(action==="unsave") {
    changeChoice("saved",button.dataset.name);
    if(modal.open)showSaved();announce("Profile removed from Saved for later.");return;
  }
  if(action==="saved") {showSaved();return;}
  if(action==="why-empty") {
    currentSheet="requirements";
    dialogBody("Two-way preferences",'<p>Each person must meet the other person’s requirements. These checks excluded all five alternatives.</p><ul>'+selection().excluded.map(t=>'<li>'+esc(t)+'</li>').join("")+'</ul>');
    return;
  }
  if(action==="explain") {
    const current=card();
    conversation.push({me:true,text:"Why this introduction?"});
    answer(current?current.introduction+" "+current.evidence.join(" "):pool().length?"You’ve already reviewed your eligible introductions. You can see your choices in Connections.":"No one currently meets both people’s stated requirements. Try a different family plan in You.");
    return;
  }
  if(action==="remember"&&suggestedTopic) {
    settings().topic=suggestedTopic;store();suggestedTopic="";
    answer("I’ve saved "+settings().topic+" in this preview profile’s memory. You can review or remove that interest at any time.");return;
  }
  if(action==="forget") {settings().topic="";store();memory();announce("Interest forgotten.");return;}
  if(action==="explore"||action==="edit") {closeModal();location.hash=action==="edit"?"you":"discover";return;}
}
document.addEventListener("click",event=>{const b=event.target.closest("button[data-action]");if(b)act(b);});
document.addEventListener("submit",event=>{
  if(event.target.id!=="composer")return;
  event.preventDefault();
  const input=event.target.elements.activity;
  const message=input.value.trim();if(!message){input.focus();return;}
  conversation.push({me:true,text:message});
  const topic=window.KindredTopics.classify(message).topic;
  suggestedTopic=topic||"";
  const response=topic?"Your answer sounds like "+topic+". "+topicQuestions[topic]:"I couldn’t place that activity in one of the four topics I know yet. What do you enjoy about it? A detail like a favorite trail, live band, recipe, or art project can help.";
  answer(response);sheet.querySelector("#activity").focus();
});
document.addEventListener("change",event=>{
  if(event.target.id==="profile")user.profile=event.target.value;
  else if(event.target.id==="family")settings().family=event.target.value;
  else return;
  store();render();document.getElementById(event.target.id)?.focus();announce("Profile preferences updated.");
});
modal.addEventListener("close",()=>{if(spoken&&voiceAvailable)window.speechSynthesis.cancel();spoken=false;currentSheet="";});
modal.addEventListener("click",event=>{if(event.target===modal)closeModal();});
window.addEventListener("hashchange",()=>{closeModal();render();screen.focus({preventScroll:true});window.scrollTo(0,0);});
async function init() {
  try {
    async function load(name) {
      const res=await fetch("./"+name);if(!res.ok)throw new Error(name);
      return res.json();
    }
    [catalog,introductions]=await Promise.all([window.KINDRED_OFFLINE?.cases || load("cases.json"),window.KINDRED_OFFLINE?.introductions || load("introductions.json")]);
    recover();render();
  } catch {
    screen.innerHTML='<section class="empty-card"><h1>Kindred couldn’t open.</h1><p>Refresh the page to load the preview profiles, or open the working Python notebook.</p><a class="btn" href="https://colab.research.google.com/github/Ochirtbilguun/wa-ev-data/blob/kindred-final/kindred_introductions.ipynb">Open notebook</a></section>';
  }
}
init();


