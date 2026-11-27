/**
 * mordix_ai — محرك حساب المعدلات الرياضي النقي (Pure Grade Calculator Engine)
 * منطق رياضي خالص لحساب المعدلات الفصلية وامتحانات BEM
 * خالٍ تماماً من أي تعامل مباشر مع الـ DOM أو المستند
 * بدون أي إيموجيات (Zero Emojis)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.GradeCalculatorEngine = factory();
    root.parseGradeInput = root.GradeCalculatorEngine.parseGrade;
    root.getTrimesterAppreciation = root.GradeCalculatorEngine.getTrimesterAppreciation;
    root.getBemAppreciation = root.GradeCalculatorEngine.getBemAppreciation;
    root.SUBJECTS_4AM_SPECS = root.GradeCalculatorEngine.SUBJECTS_4AM_SPECS;
  }
})(typeof self !== 'undefined' ? self : this, function () {

  const SUBJECTS_4AM_SPECS = [
    { id: 'arabic_4am', name: 'اللغة العربية', coef: 5, icon: 'assets/subjects/Arabic.png' },
    { id: 'math_4am', name: 'الرياضيات', coef: 4, icon: 'assets/subjects/Mathematics.png' },
    { id: 'history_geography_4am', name: 'التاريخ والجغرافيا', coef: 3, icon: 'assets/subjects/History_Geography.png' },
    { id: 'french_4am', name: 'اللغة الفرنسية', coef: 3, icon: 'assets/subjects/French.png' },
    { id: 'english_4am', name: 'اللغة الإنجليزية', coef: 2, icon: 'assets/subjects/English.png' },
    { id: 'physics_4am', name: 'العلوم الفيزيائية والتكنولوجيا', coef: 2, icon: 'assets/subjects/Physics.png' },
    { id: 'science_4am', name: 'علوم الطبيعة والحياة', coef: 2, icon: 'assets/subjects/Natural_Sciences.png' },
    { id: 'islamic_4am', name: 'التربية الإسلامية', coef: 2, icon: 'assets/subjects/Islamic_Education.png' },
    { id: 'civics_4am', name: 'التربية المدنية', coef: 1, icon: 'assets/subjects/Civic_Education.png' },
    { id: 'pe_4am', name: 'التربية البدنية والرياضية', coef: 1, icon: 'assets/subjects/Physical_Education.png' },
    { id: 'art_4am', name: 'التربية التشكيلية (الرسم)', coef: 1, icon: 'assets/subjects/Art_Education.svg' },
  ];

  const GradeCalculatorEngine = {
    SUBJECTS_4AM_SPECS,

    /**
     * معالجة وتدقيق مدخلات العلامات (0 إلى 20)
     */
    parseGrade(val) {
      if (val === null || val === undefined) {
        return { valid: true, empty: true, value: null };
      }
      const str = String(val).trim().replace(',', '.');
      if (str === '') {
        return { valid: true, empty: true, value: null };
      }
      const num = parseFloat(str);
      if (isNaN(num) || num < 0 || num > 20) {
        return { valid: false, empty: false, value: null, isOutOfRange: true };
      }
      return { valid: true, empty: false, value: Math.round(num * 100) / 100 };
    },

    /**
     * سلم التقديرات للمعدل الفصلي
     */
    getTrimesterAppreciation(avg) {
      if (avg >= 18) return { text: 'ممتاز (لوحة شرف مع تهنئة)', cls: 'bg-emerald-600 text-white' };
      if (avg >= 16) return { text: 'جيد جداً (لوحة شرف مع تشجيع)', cls: 'bg-emerald-500 text-slate-950 font-bold' };
      if (avg >= 14) return { text: 'جيد (لوحة شرف)', cls: 'bg-sky-500 text-slate-950 font-bold' };
      if (avg >= 12) return { text: 'قريب من الجيد', cls: 'bg-blue-600 text-white' };
      if (avg >= 10) return { text: 'مقبول', cls: 'bg-slate-700 text-slate-200' };
      return { text: 'دون المتوسط (بحاجة لمزيد من المجهود والاستدراك)', cls: 'bg-rose-700 text-white' };
    },

    /**
     * سلم التقديرات لامتحان شهادة التعليم المتوسط (BEM)
     */
    getBemAppreciation(avg) {
      if (avg >= 18) return { text: 'ممتاز', cls: 'bg-emerald-600 text-white' };
      if (avg >= 16) return { text: 'جيد جداً', cls: 'bg-emerald-500 text-slate-950 font-bold' };
      if (avg >= 14) return { text: 'جيد', cls: 'bg-sky-500 text-slate-950 font-bold' };
      if (avg >= 12) return { text: 'قريب من الجيد', cls: 'bg-blue-600 text-white' };
      if (avg >= 10) return { text: 'مقبول', cls: 'bg-slate-700 text-slate-200' };
      return { text: 'دون المعدل المطلوب', cls: 'bg-rose-700 text-white' };
    },

    /**
     * حساب معدل ونقاط مادة فصلية واحدة (Pure Math)
     */
    calculateTrimesterSubject(rawEval, rawQuiz1, rawQuiz2, rawExam, coef = 1) {
      const pEval = this.parseGrade(rawEval);
      const pQuiz1 = this.parseGrade(rawQuiz1);
      const pQuiz2 = this.parseGrade(rawQuiz2);
      const pExam = this.parseGrade(rawExam);

      const isValidInput = pEval.valid && pQuiz1.valid && pQuiz2.valid && pExam.valid;
      const isComplete = pEval.valid && !pEval.empty &&
                         pQuiz1.valid && !pQuiz1.empty &&
                         pExam.valid && !pExam.empty;

      if (!isValidInput || !isComplete) {
        return {
          isValid: isValidInput,
          isComplete: false,
          subjectAvg: null,
          points: null
        };
      }

      let quizAvg = pQuiz1.value;
      if (!pQuiz2.empty && pQuiz2.valid) {
        quizAvg = (pQuiz1.value + pQuiz2.value) / 2;
      }

      const monitoringAvg = (pEval.value + quizAvg) / 2;
      const subjectAvg = (monitoringAvg + (pExam.value * 2)) / 3;
      const points = subjectAvg * coef;

      return {
        isValid: true,
        isComplete: true,
        subjectAvg: Math.round(subjectAvg * 100) / 100,
        points: Math.round(points * 100) / 100
      };
    },

    /**
     * حساب النتيجة الإجمالية للفصل عبر قائمة مواد (Pure Math)
     */
    calculateTrimesterOverall(subjectEntries, totalMaxCoef = 26) {
      let completedCount = 0;
      let totalPoints = 0;
      let completedCoef = 0;
      const totalSubjects = subjectEntries.length;

      subjectEntries.forEach(sub => {
        const res = this.calculateTrimesterSubject(sub.eval, sub.quiz1, sub.quiz2, sub.exam, sub.coef);
        if (res.isComplete) {
          totalPoints += res.points;
          completedCoef += sub.coef;
          completedCount++;
        }
      });

      if (completedCount === totalSubjects && totalMaxCoef > 0) {
        const finalAvg = totalPoints / totalMaxCoef;
        return {
          status: 'complete',
          completedCount,
          totalSubjects,
          totalPoints: Math.round(totalPoints * 100) / 100,
          totalCoef: totalMaxCoef,
          average: Math.round(finalAvg * 100) / 100,
          appreciation: this.getTrimesterAppreciation(finalAvg)
        };
      } else if (completedCount > 0 && completedCoef > 0) {
        const partialAvg = totalPoints / completedCoef;
        return {
          status: 'partial',
          completedCount,
          totalSubjects,
          totalPoints: Math.round(totalPoints * 100) / 100,
          totalCoef: completedCoef,
          average: Math.round(partialAvg * 100) / 100,
          appreciation: { text: 'حساب جزئي — يرجى ملء باقي المواد', cls: 'bg-slate-800 text-amber-300' }
        };
      }

      return {
        status: 'empty',
        completedCount: 0,
        totalSubjects,
        totalPoints: 0,
        totalCoef: totalMaxCoef,
        average: null,
        appreciation: { text: 'بانتظار إدخال العلامات', cls: 'bg-slate-800 text-slate-300' }
      };
    },

    /**
     * حساب نقاط مادة BEM واحدة
     */
    calculateBemSubject(rawMark, coef = 1) {
      const pMark = this.parseGrade(rawMark);
      if (pMark.valid && !pMark.empty) {
        return {
          isValid: true,
          isComplete: true,
          points: Math.round(pMark.value * coef * 100) / 100
        };
      }
      return {
        isValid: pMark.valid,
        isComplete: false,
        points: null
      };
    },

    /**
     * حساب النتيجة الإجمالية لامتحان BEM
     */
    calculateBemOverall(subjectEntries, totalMaxCoef = 26) {
      let completedCount = 0;
      let totalPoints = 0;
      let completedCoef = 0;
      const totalSubjects = subjectEntries.length;

      subjectEntries.forEach(sub => {
        const res = this.calculateBemSubject(sub.mark, sub.coef);
        if (res.isComplete) {
          totalPoints += res.points;
          completedCoef += sub.coef;
          completedCount++;
        }
      });

      if (completedCount === totalSubjects && totalMaxCoef > 0) {
        const finalAvg = totalPoints / totalMaxCoef;
        const isPass = finalAvg >= 10.0;
        return {
          status: 'complete',
          completedCount,
          totalSubjects,
          totalPoints: Math.round(totalPoints * 100) / 100,
          totalCoef: totalMaxCoef,
          average: Math.round(finalAvg * 100) / 100,
          isPass,
          decisionText: isPass ? 'ناجح في شهادة التعليم المتوسط (BEM)' : 'غير ناجح في شهادة التعليم المتوسط',
          appreciation: this.getBemAppreciation(finalAvg)
        };
      } else if (completedCount > 0 && completedCoef > 0) {
        const partialAvg = totalPoints / completedCoef;
        return {
          status: 'partial',
          completedCount,
          totalSubjects,
          totalPoints: Math.round(totalPoints * 100) / 100,
          totalCoef: completedCoef,
          average: Math.round(partialAvg * 100) / 100,
          isPass: partialAvg >= 10.0,
          decisionText: 'حساب جزئي بانتظار إكمال باقي المواد',
          appreciation: null
        };
      }

      return {
        status: 'empty',
        completedCount: 0,
        totalSubjects,
        totalPoints: 0,
        totalCoef: totalMaxCoef,
        average: null,
        isPass: false,
        decisionText: 'بانتظار إدخال العلامات',
        appreciation: null
      };
    }
  };

  return GradeCalculatorEngine;
});
