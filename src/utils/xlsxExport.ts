import { zipSync, strToU8 } from 'fflate';

export type XlsxValue=string|number|boolean|null|undefined;
export type XlsxSheet={name:string;rows:XlsxValue[][]};

function escapeXml(value:string):string{
 return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&apos;");
}
function columnName(number:number):string{
 let value=number;
 let result='';
 while(value>0){
  const remainder=(value-1)%26;
  result=String.fromCharCode(65+remainder)+result;
  value=Math.floor((value-1)/26);
 }
 return result;
}
function safeSheetName(value:string,index:number):string{
 const cleaned=value.replace(/[:\\/?*\[\]]/g,' ').trim().slice(0,31);
 return cleaned||('Sheet'+(index+1));
}
function worksheetXml(rows:XlsxValue[][]):string{
 const rowXml=rows.map((row,rowIndex)=>{
  const cells=row.map((value,columnIndex)=>{
   const reference=columnName(columnIndex+1)+(rowIndex+1);
   if(value===null||value===undefined||value==='')return '<c r="'+reference+'"/>';
   if(typeof value==='number'&&Number.isFinite(value))return '<c r="'+reference+'"><v>'+String(value)+'</v></c>';
   if(typeof value==='boolean')return '<c r="'+reference+'" t="b"><v>'+(value?'1':'0')+'</v></c>';
   return '<c r="'+reference+'" t="inlineStr"><is><t xml:space="preserve">'+escapeXml(String(value))+'</t></is></c>';
  }).join('');
  return '<row r="'+(rowIndex+1)+'">'+cells+'</row>';
 }).join('');
 return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
  '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+
  '<sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/>'+
  '<sheetData>'+rowXml+'</sheetData><pageMargins left="0.25" right="0.25" top="0.5" bottom="0.5" header="0.2" footer="0.2"/>'+
  '</worksheet>';
}
export function createXlsxWorkbook(sheets:XlsxSheet[]):Uint8Array{
 const list=sheets.length?sheets:[{name:'Sheet1',rows:[['No data']]}];
 const names=list.map((sheet,index)=>safeSheetName(sheet.name,index));
 const overrides=list.map((_,index)=>'<Override PartName="/xl/worksheets/sheet'+(index+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('');
 const workbookSheets=list.map((_,index)=>'<sheet name="'+escapeXml(names[index])+'" sheetId="'+(index+1)+'" r:id="rId'+(index+1)+'"/>').join('');
 const workbookRels=list.map((_,index)=>'<Relationship Id="rId'+(index+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(index+1)+'.xml"/>').join('');
 const files:Record<string,Uint8Array>={};
 files['[Content_Types].xml']=strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
  '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'+
  '<Default Extension="xml" ContentType="application/xml"/>'+
  '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+
  overrides+'</Types>');
 files['_rels/.rels']=strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
  '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'+
  '</Relationships>');
 files['xl/workbook.xml']=strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
  '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'+
  '<sheets>'+workbookSheets+'</sheets></workbook>');
 files['xl/_rels/workbook.xml.rels']=strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
  '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+workbookRels+'</Relationships>');
 list.forEach((sheet,index)=>{files['xl/worksheets/sheet'+(index+1)+'.xml']=strToU8(worksheetXml(sheet.rows));});
 return zipSync(files);
}
