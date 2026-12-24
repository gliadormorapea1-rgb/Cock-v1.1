import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bird, Beef, ArrowLeft, BookOpen, Activity, Wheat } from 'lucide-react';
export const SpecialtySelectorPage:React.FC=()=>{
 const navigate=useNavigate();
 return <main className="page-container specialty-page" dir="rtl">
  <section className="specialty-hero">
   <span className="specialty-kicker">منصة الإنتاج الحيواني والزراعي المتكاملة</span>
   <h1>أهلاً بك، اختر التخصص الذي تريد العمل عليه</h1>
   <p>بيئة علمية وعملية مستقلة لكل تخصص، ببيانات وأدوات وحسابات تناسب نوع الإنتاج.</p>
  </section>
  <section className="specialty-grid" aria-label="اختيار التخصص">
   <button type="button" className="specialty-card poultry" onClick={()=>navigate('/poultry')}>
    <span className="specialty-icon"><Bird size={38}/></span><span className="specialty-label">التخصص الأول</span>
    <strong>الدواجن</strong><span className="specialty-description">صحة وأمراض الدواجن، التشخيص، التحصين، التغذية، تركيب العلائق، إدارة القطعان، والمراجع العلمية.</span>
    <span className="specialty-action">دخول قسم الدواجن <ArrowLeft size={18}/></span>
   </button>
   <button type="button" className="specialty-card livestock" onClick={()=>navigate('/livestock')}>
    <span className="specialty-icon"><Beef size={38}/></span><span className="specialty-label">التخصص الثاني</span>
    <strong>الإنتاج الحيواني</strong><span className="specialty-description">الأبقار والجاموس والأغنام والماعز والإبل: إدارة القطيع، التغذية، التناسل، الصحة، الإنتاج، والاقتصاديات.</span>
    <span className="specialty-action">دخول قسم الإنتاج الحيواني <ArrowLeft size={18}/></span>
   </button>
  </section>
  <section className="specialty-capabilities">
   <div><BookOpen/><strong>مكتبة علمية</strong><span>معلومات منظمة حسب النوع والغرض الإنتاجي.</span></div>
   <div><Wheat/><strong>أدوات تغذية</strong><span>تركيب ومراجعة العلائق ببيانات مستقلة.</span></div>
   <div><Activity/><strong>إدارة ومتابعة</strong><span>سجلات وإنتاج ومؤشرات وتقارير.</span></div>
  </section>
  <p className="specialty-footnote">يمكنك الرجوع إلى شاشة اختيار التخصص في أي وقت من القائمة الرئيسية. بيانات كل تخصص محفوظة في مساحته المستقلة.</p>
 </main>;
};
