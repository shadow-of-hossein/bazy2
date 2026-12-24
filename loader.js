// NEXORA modular loader — preserves source section and script order.
(async function(){
  const root=document.getElementById('app-root');
  const htmlFiles=["fragments/01-کد-لیست-بازی-html-آیکون-های-ثابت-لیست-بازی-ها.html", "fragments/02-کد-ورود-صفحه-ورود-اسم.html", "fragments/03-کد-پنل-تنظیمات-ورود-ادمین-پنل-تنظیمات.html", "fragments/04-کد-چرخدنده-مودال-پروفایل-با-تمام-صفحه.html", "fragments/05-کد-صفحه-چت.html", "fragments/06-کد-مار-بازی-html---صفحه-انتخاب-مود-مار.html", "fragments/07-کد-شطرنج-html---صفحه-انتخاب-مود-شطرنج.html", "fragments/08-کد-مار-بازی-کد-شطرنج-html---صفحات-مشترک-چندنف.html", "fragments/09-کد-مار-بازی-html---صفحه-بازی-مار.html", "fragments/10-کد-شطرنج-html---صفحه-بازی-شطرنج.html", "fragments/11-کد-مشترک-html---صفحه-نتیجه---مشترک-بین-مار-و-.html", "fragments/12-کد-بازی-های-دیگه.html"];
  for(const file of htmlFiles){
    const response=await fetch(file);
    if(!response.ok) throw new Error('Could not load '+file);
    root.insertAdjacentHTML('beforeend',await response.text());
  }
  const jsFiles=["scripts/01-کد-اتصال-گت-هاپ-به-فلوت.js", "scripts/02-کد-مشترک-js---utilities.js", "scripts/03-کد-مشترک-js---state-سراسری.js", "scripts/04-کد-مشترک-js---navigation-و-آیکون-های-ثابت.js", "scripts/05-کد-ورود-js.js", "scripts/06-کد-مشترک-js---global-presence-و-chat-helpers.js", "scripts/07-کد-صفحه-چت-js.js", "scripts/08-کد-چرخدنده-js.js", "scripts/09-کد-پنل-تنظیمات-js.js", "scripts/10-کد-اتصال-انلاین.js", "scripts/11-کد-مشترک-js---mode-selection-power-select-fea.js", "scripts/12-کد-مار-بازی-js.js", "scripts/13-کد-شطرنج-js.js", "scripts/14-کد-مشترک-js---result.js", "scripts/15-کد-مشترک-js---scheduled-reset-init.js"];
  for(const file of jsFiles){
    await new Promise((resolve,reject)=>{
      const s=document.createElement('script'); s.src=file; s.onload=resolve; s.onerror=()=>reject(new Error('Could not load '+file)); document.body.appendChild(s);
    });
  }
})().catch(err=>{console.error(err);document.body.insertAdjacentHTML('beforeend','<p style="color:#f88;text-align:center">خطا در بارگذاری فایل‌های بازی: '+String(err.message)+'</p>');});
