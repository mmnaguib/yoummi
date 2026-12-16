import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import HabitServices from "../../Services/HabitServices";
import { getErrorMessage } from "../../Utils/apiError";
import { habitToFormValues, HabitFormValues } from "../../Utils/Habits";
import HabitForm from "./HabitForm";
import "../../assets/styles/habits.css";

const EditHabit = () => {
  const { id } = useParams();
  const habitId = Number(id);
  const navigate = useNavigate();

  const [initialValues, setInitialValues] = useState<HabitFormValues | null>(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!habitId) {
      setLoadError("رقم العادة غير صحيح");
      return;
    }
    HabitServices.getById(habitId)
      .then((habit) => setInitialValues(habitToFormValues(habit)))
      .catch((err) => setLoadError(getErrorMessage(err, "تعذر تحميل العادة")));
  }, [habitId]);

  return (
    <div className="page">
      <header className="page-header">
        <h1>تعديل العادة</h1>
      </header>

      <div className="card">
        {loadError ? (
          <div className="empty-state">
            <p>{loadError}</p>
            <Link to="/habits" className="btn btn-secondary">
              رجوع للعادات
            </Link>
          </div>
        ) : !initialValues ? (
          <p className="muted">جاري التحميل...</p>
        ) : (
          <HabitForm
            // key عشان الفورم يتعمل من جديد بالقيم اللي اتحملت
            key={habitId}
            initialValues={initialValues}
            submitLabel="حفظ التعديلات"
            showActiveToggle
            onSubmit={async (dto) => {
              const res = await HabitServices.updateHabit(habitId, dto);
              toast.success(res.message || "تم تعديل العادة بنجاح");
              navigate("/habits");
            }}
            onCancel={() => navigate(-1)}
          />
        )}
      </div>
    </div>
  );
};

export default EditHabit;
