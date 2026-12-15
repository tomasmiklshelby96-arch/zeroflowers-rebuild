// Independent commerce logic. Integer kopecks, never derive variant prices from base price.
export function positive(n) { if (!Number.isSafeInteger(n)||n<1) throw Error('Invalid quantity'); return n; }
export function money(n) { if (!Number.isSafeInteger(n)||n<0) throw Error('Invalid price'); return n; }
export function total(lines) { return money(lines.reduce((sum,l)=>sum+money(l.price)*positive(l.quantity),0)); }
export function addLine(lines, product, variantId, quantity=1) {
  positive(quantity); if(!product.available) throw Error('Unavailable');
  const variant=product.variants.find(v=>v.id===variantId); if(!variant||variant.available===false) throw Error('Unavailable variant');
  const price=money(variant.price), id=JSON.stringify([product.id,variantId]);
  const existing=lines.find(l=>l.id===id);
  return existing ? lines.map(l=>l.id===id?{...l,price,quantity:positive(l.quantity+quantity)}:l) : [...lines,{id,productId:product.id,variantId,title:product.title,label:variant.label,price,quantity}];
}
export function setQuantity(lines,id,quantity) { if(quantity===0)return lines.filter(l=>l.id!==id); positive(quantity); return lines.map(l=>l.id===id?{...l,quantity}:l); }
export function filterProducts(products,{category='',query=''}={}) { const q=query.trim().toLocaleLowerCase('ru'); return products.filter(p=>(!category||p.categories.includes(category))&&p.title.toLocaleLowerCase('ru').includes(q)); }
export function newBouquet(id) { return {id,format:'assembled',items:[]}; }
export function setFlower(bouquet,flower,quantity) {
  if(quantity===0)return {...bouquet,items:bouquet.items.filter(x=>x.id!==flower.id)};
  positive(quantity); if(!flower.available||quantity<(flower.minimum??1))throw Error('Unavailable or below minimum');
  const item={id:flower.id,title:flower.title,price:money(flower.price),quantity};
  return {...bouquet,items:[...bouquet.items.filter(x=>x.id!==flower.id),item]};
}
export function bouquetTotal(bouquet,fees) { const fee=fees[bouquet.format]; if(fee===null||fee===undefined)return null; return money(total(bouquet.items)+money(fee)); }

export function filterFlowers(flowers,{category='',query=''}={}) {
  const q=query.trim().toLocaleLowerCase('ru');
  return flowers.filter(f=>(!category||(f.categories||[]).includes(category))&&f.title.toLocaleLowerCase('ru').includes(q));
}
export function addBouquetLine(lines,bouquet,flowers,fees) {
  if(!['assembled','loose'].includes(bouquet.format)||!bouquet.items.length)throw Error('Добавьте цветы и выберите формат');
  const current=bouquet.items.reduce((b,item)=>{
    const f=flowers.find(f=>f.id===item.id);
    if(!f)throw Error('Цветок недоступен');
    return setFlower(b,f,item.quantity);
  },{...newBouquet(bouquet.id),format:bouquet.format});
  const price=bouquetTotal(current,fees);
  if(price===null)throw Error('Стоимость упаковки не подтверждена');
  const items=current.items.sort((a,b)=>a.id.localeCompare(b.id));
  const id=JSON.stringify(['bouquet',current.format,items.map(x=>[x.id,x.quantity])]);
  const existing=lines.find(l=>l.id===id);
  return existing?lines.map(l=>l.id===id?{...l,price,items,quantity:positive(l.quantity+1)}:l):[...lines,{id,kind:'bouquet',title:'Собранная композиция',label:current.format==='assembled'?'Букет':'Охапка',format:current.format,items,price,quantity:1}];
}
