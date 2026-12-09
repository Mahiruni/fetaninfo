'use strict';
// Normalize only provider-reported squad data. Formation positions are not supplied as coordinates.
function normalizeSquad(team){
 const players=items=>Array.isArray(items)?items.filter(p=>p&&Number.isSafeInteger(p.id)&&typeof p.name==='string'&&p.name.trim()).slice(0,50).map(p=>({id:p.id,name:p.name.trim(),position:typeof p.position==='string'?p.position:null,shirtNumber:Number.isInteger(p.shirtNumber)&&p.shirtNumber>=0&&p.shirtNumber<=99?p.shirtNumber:null})):[];
 const lineup=players(team?.lineup),bench=players(team?.bench);
 const formation=typeof team?.formation==='string'&&/^[1-9](?:-[1-9]){1,4}$/.test(team.formation)&&team.formation.split('-').reduce((a,n)=>a+Number(n),0)===10?team.formation:null;
 return {formation,lineup,bench};
}
module.exports={normalizeSquad};
