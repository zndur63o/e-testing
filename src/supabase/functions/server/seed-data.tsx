// This file contains functions to seed initial data for the Revalida platform
import * as kv from './kv_store.tsx';
import { createClient } from 'npm:@supabase/supabase-js@2';

const generateId = () => crypto.randomUUID();

export async function seedDemoData() {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  try {
    // Check if demo admin already exists
    const existingAdmin = await kv.getByPrefix('user:');
    const adminExists = existingAdmin.some((u: any) => u.email === 'admin@revalida.com');

    if (!adminExists) {
      // Create demo admin user
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: 'admin@revalida.com',
        password: 'admin123',
        user_metadata: { name: 'Admin User' },
        email_confirm: true
      });

      if (!authError && authData.user) {
        await kv.set(`user:${authData.user.id}`, {
          id: authData.user.id,
          email: 'admin@revalida.com',
          name: 'Admin User',
          role: 'admin',
          createdAt: new Date().toISOString()
        });

        console.log('Demo admin user created successfully');
      }
    }

    // Create sample questions
    const sampleQuestions = [
      {
        question: 'What is the most common cause of bacterial meningitis in adults?',
        options: [
          'Streptococcus pneumoniae',
          'Neisseria meningitidis',
          'Haemophilus influenzae',
          'Listeria monocytogenes'
        ],
        correctAnswer: 0,
        explanation: 'Streptococcus pneumoniae is the most common cause of bacterial meningitis in adults, accounting for approximately 50% of cases.',
        category: 'Internal Medicine',
        difficulty: 'Medium'
      },
      {
        question: 'Which of the following is a contraindication for thrombolytic therapy in acute MI?',
        options: [
          'Age over 75 years',
          'Recent major surgery within 2 weeks',
          'Blood pressure of 150/95 mmHg',
          'History of peptic ulcer disease'
        ],
        correctAnswer: 1,
        explanation: 'Recent major surgery within 2 weeks is an absolute contraindication for thrombolytic therapy due to the high risk of bleeding.',
        category: 'Internal Medicine',
        difficulty: 'Hard'
      },
      {
        question: 'What is the initial drug of choice for status epilepticus?',
        options: [
          'Phenytoin',
          'Phenobarbital',
          'Lorazepam',
          'Diazepam'
        ],
        correctAnswer: 2,
        explanation: 'Lorazepam is the preferred initial treatment for status epilepticus due to its rapid onset and longer duration of action compared to diazepam.',
        category: 'General Medicine',
        difficulty: 'Medium'
      },
      {
        question: 'Which sign indicates a positive Babinski reflex?',
        options: [
          'Plantar flexion of the great toe',
          'Dorsiflexion of the great toe with fanning of other toes',
          'Flexion of all toes',
          'No movement of toes'
        ],
        correctAnswer: 1,
        explanation: 'A positive Babinski reflex is characterized by dorsiflexion (upward movement) of the great toe with fanning of the other toes, indicating an upper motor neuron lesion.',
        category: 'General Medicine',
        difficulty: 'Easy'
      },
      {
        question: 'What is the first-line surgical treatment for acute appendicitis?',
        options: [
          'Open appendectomy',
          'Laparoscopic appendectomy',
          'Antibiotic therapy alone',
          'Observation'
        ],
        correctAnswer: 1,
        explanation: 'Laparoscopic appendectomy has become the preferred surgical approach for acute appendicitis due to lower complications, faster recovery, and better cosmetic results.',
        category: 'Surgery',
        difficulty: 'Easy'
      },
      {
        question: 'Which vaccine is contraindicated in pregnancy?',
        options: [
          'Influenza vaccine',
          'Tetanus vaccine',
          'MMR vaccine',
          'Hepatitis B vaccine'
        ],
        correctAnswer: 2,
        explanation: 'MMR (Measles, Mumps, Rubella) vaccine is a live attenuated vaccine and is contraindicated during pregnancy due to theoretical risk to the fetus.',
        category: 'Obstetrics & Gynecology',
        difficulty: 'Easy'
      },
      {
        question: 'What is the most common congenital heart defect?',
        options: [
          'Atrial septal defect',
          'Ventricular septal defect',
          'Patent ductus arteriosus',
          'Tetralogy of Fallot'
        ],
        correctAnswer: 1,
        explanation: 'Ventricular septal defect (VSD) is the most common congenital heart defect, accounting for approximately 30-40% of all congenital heart diseases.',
        category: 'Pediatrics',
        difficulty: 'Easy'
      },
      {
        question: 'Which laboratory finding is most specific for diabetic ketoacidosis?',
        options: [
          'Hyperglycemia',
          'Metabolic acidosis',
          'Ketonemia',
          'Glucosuria'
        ],
        correctAnswer: 2,
        explanation: 'While all options may be present in DKA, ketonemia (presence of ketones in blood) is the most specific finding that distinguishes DKA from other hyperglycemic states.',
        category: 'Internal Medicine',
        difficulty: 'Medium'
      },
      {
        question: 'What is the recommended management for a complete molar pregnancy?',
        options: [
          'Expectant management',
          'Medical management with methotrexate',
          'Suction curettage',
          'Hysterectomy'
        ],
        correctAnswer: 2,
        explanation: 'Suction curettage is the treatment of choice for complete molar pregnancy, with close follow-up of hCG levels to monitor for malignant transformation.',
        category: 'Obstetrics & Gynecology',
        difficulty: 'Hard'
      },
      {
        question: 'Which antibiotic is most commonly associated with Clostridium difficile infection?',
        options: [
          'Amoxicillin',
          'Clindamycin',
          'Azithromycin',
          'Ciprofloxacin'
        ],
        correctAnswer: 1,
        explanation: 'Clindamycin has the highest risk of causing C. difficile infection, though fluoroquinolones and broad-spectrum penicillins are also common culprits.',
        category: 'Internal Medicine',
        difficulty: 'Medium'
      }
    ];

    const questionIds = [];
    for (const q of sampleQuestions) {
      const questionId = generateId();
      await kv.set(`question:${questionId}`, {
        id: questionId,
        ...q,
        createdAt: new Date().toISOString(),
        createdBy: 'system'
      });
      questionIds.push(questionId);
    }

    console.log(`Created ${questionIds.length} sample questions`);

    // Create sample exams
    const exam1Id = generateId();
    await kv.set(`exam:${exam1Id}`, {
      id: exam1Id,
      title: 'Internal Medicine Practice Exam',
      description: 'Comprehensive exam covering internal medicine topics including cardiology, infectious diseases, and endocrinology.',
      duration: 60,
      passingScore: 70,
      questionCount: 5,
      createdAt: new Date().toISOString(),
      createdBy: 'system'
    });
    await kv.set(`exam_questions:${exam1Id}`, questionIds.slice(0, 5));

    const exam2Id = generateId();
    await kv.set(`exam:${exam2Id}`, {
      id: exam2Id,
      title: 'Mixed Medical Specialties Exam',
      description: 'Test your knowledge across multiple medical specialties including surgery, pediatrics, and OB-GYN.',
      duration: 45,
      passingScore: 75,
      questionCount: 5,
      createdAt: new Date().toISOString(),
      createdBy: 'system'
    });
    await kv.set(`exam_questions:${exam2Id}`, questionIds.slice(5, 10));

    console.log('Created 2 sample exams');

    // Create sample study materials
    const materials = [
      {
        title: 'Introduction to Bacterial Meningitis',
        category: 'Internal Medicine',
        content: `Bacterial meningitis is a serious infection of the meninges, the membranes covering the brain and spinal cord. It requires prompt diagnosis and treatment to prevent serious complications and death.

Etiology:
The most common causative organisms vary by age:
- Neonates: Group B Streptococcus, E. coli, Listeria monocytogenes
- Children and young adults: Neisseria meningitidis, Streptococcus pneumoniae
- Adults: Streptococcus pneumoniae (most common), Neisseria meningitidis
- Elderly: Streptococcus pneumoniae, Listeria monocytogenes

Clinical Presentation:
Classic triad includes:
1. Fever
2. Headache
3. Neck stiffness

Additional symptoms may include:
- Altered mental status
- Photophobia
- Nausea and vomiting
- Seizures
- Focal neurological deficits

Diagnosis:
- Lumbar puncture with CSF analysis (increased WBC, decreased glucose, increased protein)
- Blood cultures
- CT scan before LP if concern for increased intracranial pressure

Treatment:
- Empiric antibiotics should be started immediately
- Third-generation cephalosporin (ceftriaxone or cefotaxime)
- Add vancomycin for suspected S. pneumoniae
- Add ampicillin for Listeria coverage in neonates and elderly
- Dexamethasone for suspected pneumococcal meningitis`,
        type: 'Article'
      },
      {
        title: 'Acute Myocardial Infarction Management',
        category: 'Internal Medicine',
        content: `Acute myocardial infarction (AMI) is a medical emergency requiring immediate intervention to minimize myocardial damage and improve outcomes.

Types of AMI:
1. STEMI (ST-Elevation MI): Complete occlusion of coronary artery
2. NSTEMI (Non-ST-Elevation MI): Partial occlusion

Clinical Presentation:
- Chest pain (pressure, squeezing, or heaviness)
- Radiation to left arm, jaw, or back
- Associated symptoms: dyspnea, diaphoresis, nausea, lightheadedness

Diagnosis:
- ECG: ST elevations, Q waves, T wave inversions
- Cardiac biomarkers: Troponin (most sensitive and specific), CK-MB
- Echocardiography: Wall motion abnormalities

Immediate Management (MONA):
- Morphine (for pain control)
- Oxygen (if hypoxic)
- Nitroglycerin (unless contraindicated)
- Aspirin (loading dose 162-325 mg)

Reperfusion Therapy:
For STEMI:
- Primary PCI (preferred if available within 90 minutes)
- Thrombolytic therapy (if PCI not available within 120 minutes)

Contraindications to thrombolysis:
- Recent major surgery (within 2 weeks)
- Active bleeding or bleeding disorder
- History of intracranial hemorrhage
- Recent stroke (within 3 months)
- Uncontrolled hypertension (>180/110)

Additional Management:
- Dual antiplatelet therapy (aspirin + P2Y12 inhibitor)
- Beta-blocker (within 24 hours if stable)
- ACE inhibitor (especially if heart failure or anterior MI)
- Statin therapy`,
        type: 'Guide'
      },
      {
        title: 'Pediatric Vaccinations Schedule',
        category: 'Pediatrics',
        content: `Immunizations are one of the most important preventive measures in pediatric healthcare. Following the recommended vaccination schedule helps protect children from serious infectious diseases.

Birth:
- Hepatitis B (1st dose)

2 Months:
- DTaP (Diphtheria, Tetanus, Pertussis) - 1st dose
- IPV (Polio) - 1st dose
- Hib (Haemophilus influenzae type b) - 1st dose
- PCV (Pneumococcal) - 1st dose
- Rotavirus - 1st dose
- Hepatitis B - 2nd dose

4 Months:
- DTaP - 2nd dose
- IPV - 2nd dose
- Hib - 2nd dose
- PCV - 2nd dose
- Rotavirus - 2nd dose

6 Months:
- DTaP - 3rd dose
- IPV - 3rd dose
- Hib - 3rd dose
- PCV - 3rd dose
- Rotavirus - 3rd dose (if needed)
- Hepatitis B - 3rd dose
- Influenza (annually thereafter)

12-15 Months:
- MMR (Measles, Mumps, Rubella) - 1st dose
- Varicella - 1st dose
- Hib - booster
- PCV - booster

4-6 Years:
- DTaP - booster
- IPV - booster
- MMR - 2nd dose
- Varicella - 2nd dose

11-12 Years:
- Tdap booster
- HPV (Human Papillomavirus) - 2 or 3 dose series
- Meningococcal - 1st dose

16 Years:
- Meningococcal - booster

Contraindications:
- Severe allergic reaction to previous dose
- Live vaccines (MMR, Varicella, Rotavirus) in immunocompromised patients
- Pregnancy (for live vaccines)`,
        type: 'Reference'
      }
    ];

    for (const material of materials) {
      const materialId = generateId();
      await kv.set(`study_material:${materialId}`, {
        id: materialId,
        ...material,
        createdAt: new Date().toISOString(),
        createdBy: 'system'
      });
    }

    console.log('Created sample study materials');

    return { success: true, message: 'Demo data seeded successfully' };
  } catch (error) {
    console.error('Error seeding data:', error);
    return { success: false, error: error.message };
  }
}