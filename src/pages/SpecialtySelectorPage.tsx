import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bird, Beef, ArrowLeft, BookOpen, Activity, Wheat, Stethoscope } from 'lucide-react';

export const SpecialtySelectorPage: React.FC = () => {
  const navigate = useNavigate();
  return <main className="page-container specialty-page" dir="rtl">
    <section className="specialty-hero">
      <span className="specialty-kicker">Cock · منصة الإدارة والصحة والإنتاج</span>
      <h1>أهلاً بك في Cock</h1>
      <p>اختر المجال الذي تريد العمل عليه. لكل مجال أدواته وبياناته ومكتبته، مع تنظيم واضح يفصل بين الدواجن والإنتاج الحيواني.</p>
    </section>

    <section className="specialty-grid" aria-label="اختيار المجال">
      <button type="button" className="specialty-card poultry" onClick={() => navigate('/poultry')}>
        <span className="specialty-icon"><Bird size={38}/></span>
        <span className="specialty-label">الصحة والتغذية والإدارة</span>
        <strong>الدواجن</strong>
        <span className="specialty-description">موسوعة الأمراض والتشخيص، برامج التحصين، تركيب العلائق، إدارة القطيع، تحليل الصور، والمراجع العلمية.</span>
        <span className="specialty-action">دخول قسم الدواجن <ArrowLeft size={18}/></span>
      </button>
      <button type="button" className="specialty-card livestock" onClick={() => navigate('/livestock')}>
        <span className="specialty-icon"><Beef size={38}/></span>
        <span className="specialty-label">إدارة القطيع والإنتاج</span>
        <strong>الإنتاج الحيواني</strong>
        <span className="specialty-description">الأبقار والجاموس: إدارة الحيوانات، التغذية وتركيب العلائق، الصحة والتحصين، التناسل، الإنتاج، والتكاليف.</span>
        <span className="specialty-action">دخول قسم الإنتاج الحيواني <ArrowLeft size={18}/></span>
      </button>
    </section>

    <section className="specialty-capabilities" aria-label="الخدمات المشتركة">
      <div><BookOpen/><strong>مكتبة ومراجع</strong><span>مصادر منظمة يمكن الرجوع إليها داخل كل مجال.</span></div>
      <div><Wheat/><strong>التغذية والحسابات</strong><span>أدوات تغذية منفصلة بحسب نوع الإنتاج واحتياجاته.</span></div>
      <div><Stethoscope/><strong>الصحة والتشخيص</strong><span>معلومات صحية وأدوات مساعدة لكل تخصص.</span></div>
      <div><Activity/><strong>الإدارة والمتابعة</strong><span>سجلات ومؤشرات وتقارير تشغيلية.</span></div>
    </section>
    <p className="specialty-footnote">يمكنك الرجوع إلى هذه الصفحة من القائمة الجانبية في أي وقت. إعادة التنظيم لا تغيّر بياناتك المحفوظة أو نتائجك السابقة.</p>
  </main>;
};
