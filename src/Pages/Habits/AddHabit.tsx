import React from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import HabitServices from "../../Services/HabitServices";
import HabitForm from "./HabitForm";
import "../../assets/styles/habits.css";

const AddHabit = () => {
  const navigate = useNavigate();

  return (
    <div className="page">
      <header className="page-header">
        <h1>إضافة عادة جديدة</h1>
      </header>

      <div className="card">
        <HabitForm
          submitLabel="إضافة العادة"
          onSubmit={async (dto) => {
            const res = await HabitServices.addHabit(dto);
            toast.success(res.message || "تم إضافة العادة بنجاح");
            navigate("/habits");
          }}
          onCancel={() => navigate(-1)}
        />
      </div>
    </div>
  );
};

export default AddHabit;
