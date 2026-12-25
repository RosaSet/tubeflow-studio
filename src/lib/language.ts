export const english = localStorage.getItem('tf-lang') === 'en';
document.documentElement.lang = english ? 'en' : 'km';
export function tr(km:string,en:string){return english?en:km}
export function switchLanguage(){
  localStorage.setItem('tf-lang',english?'km':'en');
  location.reload();
}
