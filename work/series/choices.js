// 切换示意数据时，同步更新按键状态，方便键盘和读屏用户辨认选择。
function choices(id,initial,render){
 const buttons=[...$(id).querySelectorAll('button')]
 function choose(n){
  buttons.forEach(btn=>btn.setAttribute('aria-pressed',Number(btn.value)===n))
  render(n)
 }
 buttons.forEach(btn=>btn.onclick=()=>choose(Number(btn.value)))
 choose(initial)
}
