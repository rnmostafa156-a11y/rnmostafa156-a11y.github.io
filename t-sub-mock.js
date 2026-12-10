/* t-sub-mock.js - trial page only. Plays the app exactly as a subscriber sees it, using only the
   free lesson's questions (already public). No production write, no paid content. */
(function () {
  try { localStorage.setItem('ttt_nick', 'zz-تجربة مشترك'); } catch (e) {}
  var EN = [{"id": "ad3b8f59-6a4d-42ea-9d7a-a24bc2518466", "subject": "English", "lesson": "CPR / emergency reading", "question": "How deep should chest compressions be?", "options": ["1 cm", "3 cm", "5 cm", "10 cm"], "answer": 2, "explanation": "", "icon": "📗", "published": true}, {"id": "f888f358-e1bb-4c91-a523-3e20f43cb862", "subject": "English", "lesson": "CPR / emergency reading", "question": "What device can deliver an electric shock to restart the heart?", "options": ["Stethoscope", "Thermometer", "Automated external defibrillator (AED)", "Syringe"], "answer": 2, "explanation": "", "icon": "📗", "published": true}, {"id": "87a7dc91-7ede-45e0-ac2c-9071e14a3886", "subject": "English", "lesson": "CPR / emergency reading", "question": "Why are chest compressions important?", "options": ["They keep oxygen moving to the brain and organs", "They wake up the patient", "They make nurses strong", "They are easy to do"], "answer": 0, "explanation": "", "icon": "📗", "published": true}, {"id": "1e4778ec-89e8-4f2c-bf44-9ff16c33959b", "subject": "English", "lesson": "CPR / emergency reading", "question": "What should be checked first in an emergency?", "options": ["The patient's shoes", "The scene safety", "The patient's wallet", "The nurse's phone"], "answer": 1, "explanation": "", "icon": "📗", "published": true}, {"id": "eca628d5-5cef-48cf-802e-b4d8939ecddc", "subject": "English", "lesson": "CPR / emergency reading", "question": "What does 'unconscious' mean in this passage?", "options": ["Awake and alert", "Not aware or responsive", "Eating quickly", "Smiling at the nurse"], "answer": 1, "explanation": "", "icon": "📗", "published": true}, {"id": "662c01cc-b763-4e8f-8f23-fa99a11b5190", "subject": "English", "lesson": "CPR / emergency reading", "question": "When giving rescue breaths, what should the nurse look for?", "options": ["Chest rising", "Foot movement", "Eye contact", "Hand squeeze"], "answer": 0, "explanation": "", "icon": "📗", "published": true}, {"id": "872dd222-38cb-4dec-bbed-ba6854e9058c", "subject": "English", "lesson": "CPR / emergency reading", "question": "What is CPR used for?", "options": ["When a patient is hungry", "When a person's heart or breathing stops", "When a nurse is tired", "When a patient is awake"], "answer": 1, "explanation": "", "icon": "📗", "published": true}, {"id": "214ce59a-961f-4f2f-bf44-b8d1a6e96b7b", "subject": "English", "lesson": "CPR / emergency reading", "question": "What should the nurse do if the patient is unresponsive?", "options": ["Start reading notes", "Call for help and activate emergency services", "Give water", "Wait quietly"], "answer": 1, "explanation": "", "icon": "📗", "published": true}, {"id": "9c0a6f71-6179-43e7-82f1-232676b7fcb2", "subject": "English", "lesson": "CPR / emergency reading", "question": "What is the purpose of tilting the head and lifting the chin?", "options": ["To open the airway", "To check memory", "To make the patient comfortable", "To move the neck"], "answer": 0, "explanation": "", "icon": "📗", "published": true}, {"id": "0c1f0bb9-e7fb-4eb4-b538-dc25e698fc34", "subject": "English", "lesson": "CPR / emergency reading", "question": "What is the correct compression rate?", "options": ["40-60 per minute", "60-80 per minute", "100-120 per minute", "150-200 per minute"], "answer": 2, "explanation": "", "icon": "📗", "published": true}];
  function wrap(c) {
    if (!c || c.__subMock) return c;
    var o = c.rpc.bind(c);
    c.rpc = function (n, a) {
      if (n === 'lock_status') return Promise.resolve({ data: { locked: false, days_left: 9 }, error: null });
      if (n === 'content_quiz_v1') return Promise.resolve({ data: { questions: EN }, error: null });
      if (n === 'content_files_v1') return Promise.resolve({ data: { files: [] }, error: null });
      return o(n, a);
    };
    c.__subMock = 1;
    return c;
  }
  function arm() {
    var sup = window.supabase;
    if (!sup || !sup.createClient || sup.createClient.__m) return !!sup;
    var oc = sup.createClient;
    sup.createClient = function () { return wrap(oc.apply(this, arguments)); };
    sup.createClient.__m = 1;
    return true;
  }
  if (!arm()) {
    var t = setInterval(function () { if (arm()) clearInterval(t); }, 5);
    setTimeout(function () { clearInterval(t); }, 15000);
  }
})();
