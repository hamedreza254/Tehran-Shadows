const shelves={
 bakery:[{name:'Barbari bread · نان بربری',price:45000},{name:'Sangak bread · نان سنگک',price:65000},{name:'Black tea · چای',price:38000}],
 grocery:[{name:'Doogh · دوغ',price:42000},{name:'Pistachios · پسته',price:145000},{name:'Mineral water · آب معدنی',price:18000}],
 cafe:[{name:'Persian tea · چای ایرانی',price:55000},{name:'Cardamom coffee · قهوه',price:95000},{name:'Saffron ice cream · بستنی زعفرانی',price:110000}],
 general:[{name:'Notebook · دفتر',price:60000},{name:'Water · آب',price:18000},{name:'Sunflower seeds · تخمه',price:35000}]
};
const toman=value=>`${new Intl.NumberFormat('fa-IR').format(value)} تومان`;
export class ShopSystem{
 constructor(shops,ui){this.shops=shops;this.ui=ui;this.open=false;this.current=null;this.balance=500000;this.inventory=[];this.onClose=()=>{};ui.close.addEventListener('click',()=>this.close());ui.offers.forEach((button,index)=>button.addEventListener('click',()=>this.purchase(index)))}
 nearest(position,radius=4.2){let found=null,best=radius*radius;for(const shop of this.shops){const dx=shop.x-position.x,dz=shop.z-position.z,d2=dx*dx+dz*dz;if(d2<best){best=d2;found=shop}}return found}
 openAt(shop){if(this.open||!shop)return false;this.current=shop;this.open=true;this.ui.name.textContent=shop.name;this.ui.category.textContent=shop.kind==='bakery'?'NARGES BAKERY · نانوایی محله':shop.kind==='grocery'?'SEPEHR MARKET · سوپرمارکت':shop.kind==='cafe'?'MAHTAB CAFE · کافه مهتاب':'MEHRABAD LOCAL STORE';const items=shelves[shop.kind]||shelves.general;this.ui.offers.forEach((button,i)=>{const item=items[i];button.disabled=!item;button.querySelector('.offer-name').textContent=item?.name||'—';button.querySelector('.offer-price').textContent=item?toman(item.price):'';button.dataset.index=String(i)});this.ui.balance.textContent=toman(this.balance);this.ui.status.textContent='Choose an item · خرید با ۱ / ۲ / ۳';this.ui.screen.classList.remove('hidden');return true}
 purchase(index){if(!this.open||!this.current)return false;const item=(shelves[this.current.kind]||shelves.general)[index];if(!item)return false;if(this.balance<item.price){this.ui.status.textContent='Not enough cash · موجودی کافی نیست';return false}this.balance-=item.price;this.inventory.push(item.name);this.ui.balance.textContent=toman(this.balance);this.ui.status.textContent=`Purchased ${item.name} · خرید انجام شد`;return true}
 close(){if(!this.open)return;this.open=false;this.current=null;this.ui.screen.classList.add('hidden');this.onClose()}
}
