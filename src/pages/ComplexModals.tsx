import { useEffect, useRef, useState } from "react";
import type { ResidentialComplex } from "../types";
import type { ComplexExtra } from "../data/complexDetails";
import { getComplexExtra } from "../data/complexDetails";
import { Icon } from "../components/Icon";

export interface NewComplexValue {
  id: string;
  name: string;
  address: string;
  district: string;
  buildings: number;
  manager: string;
}

/** Заглушка карточки ЖК для только что созданного объекта. */
export function buildNewComplexExtra(value: NewComplexValue): ComplexExtra {
  return {
    city: "Астана",
    district: value.district || "район Есиль",
    developer: "Уточняется",
    buildClass: "Комфорт",
    builtYear: String(new Date().getFullYear()),
    totalArea: value.buildings * 18000,
    livingArea: value.buildings * 14000,
    commercialArea: value.buildings * 900,
    parkingPlaces: value.buildings * 40,
    greenArea: "—",
    cover: "/complexes_real/qasteev.jpg",
    coverPosition: "center",
    phone: "+7 700 000 00 00",
    email: "office@nova-management.kz",
    workingHours: "Пн–Пт 09:00–18:00",
    entranceCode: "0000#",
    lifts: value.buildings * 3,
    cctv: value.buildings * 12,
    fireSystems: value.buildings,
    intercoms: value.buildings * 2,
    meters: String(value.buildings * 420),
    houses: Array.from({ length: value.buildings }, (_, index) => ({
      number: `Дом ${index + 1} · ${value.address}`,
      address: value.address,
      floors: 12,
      entrances: 2,
      apartments: 96,
      year: new Date().getFullYear(),
      lifts: 2,
      area: 11800,
      status: "ok" as const,
      note: "Данные уточняются",
    })),
    apartmentsList: [],
    residentsList: [],
    staff: [
      {
        name: value.manager,
        position: "Управляющий ЖК",
        phone: "+7 700 000 00 00",
        shift: "Пн–Пт 09:00–18:00",
        load: 0,
      },
    ],
    requestList: [],
    finance: [],
    utilities: [
      {
        name: "Содержание и ремонт жилья",
        provider: "Nova Management",
        tariff: "110 ₸/м²",
        consumers: "—",
      },
    ],
    parking: [],
    cleaning: [],
    announcements: [],
  };
}

/**
 * Демо-фотографии для нового ЖК: пользователь может выбрать одну из четырёх
 * или загрузить своё изображение (оно сохранится в этом браузере).
 */
const PHOTO_PRESETS = [
  { src: "/complexes_real/triumph-astany.jpg", label: "Высотный комплекс" },
  { src: "/complexes_real/bigville-pokolenie.jpg", label: "Квартальная застройка" },
  { src: "/complexes_real/nexpo-classic-style.jpg", label: "Бизнес-класс" },
  { src: "/complexes_real/qasteev.jpg", label: "Двор с бульваром" },
];

interface CoverState {
  cover: string;
  coverPosition: string;
}

function useCover(initial?: CoverState) {
  const [cover, setCover] = useState<CoverState>(
    initial ?? { cover: PHOTO_PRESETS[0].src, coverPosition: "center 40%" },
  );
  return { cover, setCover };
}

export function NewComplexPhotoPicker({
  value,
  onChange,
}: {
  value: CoverState;
  onChange: (next: CoverState) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  const loadFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Выберите файл изображения (JPG, PNG или WebP)");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Фото должно быть меньше 2 МБ");
      return;
    }
    setError("");
    const reader = new FileReader();
    reader.onload = () => onChange({ cover: String(reader.result), coverPosition: "center" });
    reader.readAsDataURL(file);
  };

  return (
    <div className="cover-picker">
      <div
        className="cover-picker-preview"
        style={
          {
            "--cover-image": `url(${value.cover})`,
            backgroundPosition: value.coverPosition,
          } as React.CSSProperties
        }
      />
      <div className="cover-picker-grid">
        {PHOTO_PRESETS.map((preset) => {
          const active = !value.cover.startsWith("data:") && value.cover === preset.src;
          return (
            <button
              key={preset.src}
              type="button"
              title={preset.label}
              className={active ? "active" : ""}
              onClick={() => onChange({ cover: preset.src, coverPosition: "center" })}
            >
              <img src={preset.src} alt={preset.label} />
            </button>
          );
        })}
        <button type="button" className="upload" onClick={() => fileRef.current?.click()}>
          <Icon name="plus" />
          <span>Своё фото</span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) loadFile(file);
          }}
        />
      </div>
      {error && <small className="cover-picker-error">{error}</small>}
    </div>
  );
}

export function NewComplexModal({
  onClose,
  onCreate,
  onOpenComplex,
}: {
  onClose: () => void;
  onCreate: (value: NewComplexValue) => { id: string } | void;
  onOpenComplex: (id: string) => void;
}) {
  const [form, setForm] = useState({ name: "", address: "", district: "", buildings: 0, manager: "" });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<{ id: string; name: string } | null>(null);
  const { cover, setCover } = useCover();

  const set = (key: keyof typeof form, value: string | number) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.address.trim() || !form.manager.trim()) {
      setError("Заполните название, адрес и управляющего");
      return;
    }
    if (form.buildings < 1) {
      setError("Укажите количество домов");
      return;
    }
    setError("");
    const id = `custom-${Date.now()}`;
    const result = onCreate({ ...form, id });
    const createdId = result && "id" in result ? result.id : id;
    setSaved({ id: createdId, name: form.name });
    setForm({ name: "", address: "", district: "", buildings: 0, manager: "" });
  };

  return (
    <div className="modal-backdrop">
      <form className="modal compact-modal complex-form-modal" onSubmit={submit}>
        <div className="modal-head">
          <h2>Новый жилой комплекс</h2>
          <button type="button" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        {saved ? (
          <div className="modal-success">
            <Icon name="check" size={26} />
            <b>ЖК «{saved.name}» добавлен в список</b>
            <span>Карточка создана с заготовкой. После сохранения данных все разделы будут заполнены.</span>
            <div className="modal-actions inline">
              <button type="button" className="btn secondary" onClick={onClose}>
                Закрыть
              </button>
              <button
                type="button"
                className="btn primary"
                onClick={() => {
                  onOpenComplex(saved.id);
                  onClose();
                }}
              >
                Открыть карточку
              </button>
            </div>
          </div>
        ) : (
          <>
            {error && (
              <div className="form-error">
                <Icon name="alert" size={15} />
                {error}
              </div>
            )}
            <div className="form-grid">
              <label className="span2">
                Название
                <input
                  value={form.name}
                  onChange={(event) => set("name", event.target.value)}
                  placeholder="Например, Керей Сити"
                  autoFocus
                />
              </label>
              <label className="span2">
                Адрес
                <input
                  value={form.address}
                  onChange={(event) => set("address", event.target.value)}
                  placeholder="ул. Керей-Жанибек хандар, 25"
                />
              </label>
              <label>
                Район
                <input
                  value={form.district}
                  onChange={(event) => set("district", event.target.value)}
                  placeholder="район Есиль"
                />
              </label>
              <label>
                Количество домов
                <input
                  type="number"
                  min={1}
                  value={form.buildings || ""}
                  onChange={(event) => set("buildings", Number(event.target.value))}
                />
              </label>
              <label className="span2">
                Управляющий
                <input
                  value={form.manager}
                  onChange={(event) => set("manager", event.target.value)}
                  placeholder="ФИО управляющего"
                />
              </label>
              <div className="span2">
                <span className="field-label">Фотография комплекса</span>
                <NewComplexPhotoPicker value={cover} onChange={setCover} />
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn secondary" onClick={onClose}>
                Отмена
              </button>
              <button className="btn primary">Создать ЖК</button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}

export interface ComplexEditPatch {
  name?: string;
  address?: string;
  district?: string;
  manager?: string;
  phone?: string;
  email?: string;
  workingHours?: string;
  cover?: string;
  coverPosition?: string;
  status?: ResidentialComplex["status"];
}

export function EditComplexModal({
  complex,
  onClose,
  onSave,
}: {
  complex: ResidentialComplex;
  onClose: () => void;
  onSave: (patch: ComplexEditPatch & { ext?: Partial<ComplexExtra> }) => void;
}) {
  const [name, setName] = useState(complex.name);
  const [address, setAddress] = useState(complex.address);
  const [district, setDistrict] = useState(complex.district ?? "");
  const [manager, setManager] = useState(complex.manager);
  const [status, setStatus] = useState<ResidentialComplex["status"]>(complex.status);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [workingHours, setWorkingHours] = useState("Пн–Пт 09:00–18:00");
  const { cover, setCover } = useCover(
    complex.cover ? { cover: complex.cover, coverPosition: complex.coverPosition ?? "center" } : undefined,
  );

  useEffect(() => {
    const extra = getComplexExtra(complex.id);
    setName(complex.name);
    setAddress(complex.address);
    setDistrict(complex.district ?? extra?.district ?? "");
    setManager(complex.manager);
    setStatus(complex.status);
    setPhone(extra?.phone ?? "");
    setEmail(extra?.email ?? "");
    setWorkingHours(extra?.workingHours ?? "Пн–Пт 09:00–18:00");
    setCover(
      complex.cover
        ? { cover: complex.cover, coverPosition: complex.coverPosition ?? "center" }
        : { cover: "/complexes_real/qasteev.jpg", coverPosition: "center" },
    );
  }, [complex.id]);

  return (
    <div className="modal-backdrop">
      <form
        className="modal compact-modal complex-form-modal"
        onSubmit={(event) => {
          event.preventDefault();
          onSave({
            name: name.trim() || complex.name,
            address: address.trim() || complex.address,
            district,
            manager: manager.trim() || complex.manager,
            status,
            ...(phone.trim() ? { phone: phone.trim() } : {}),
            ...(email.trim() ? { email: email.trim() } : {}),
            ...(workingHours.trim() ? { workingHours: workingHours.trim() } : {}),
            cover: cover.cover,
            coverPosition: cover.coverPosition,
          });
        }}
      >
        <div className="modal-head">
          <h2>Редактировать ЖК</h2>
          <button type="button" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        <div className="form-grid">
          <label className="span2">
            Название
            <input value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <label className="span2">
            Адрес
            <input value={address} onChange={(event) => setAddress(event.target.value)} />
          </label>
          <label>
            Район
            <input value={district} onChange={(event) => setDistrict(event.target.value)} />
          </label>
          <label>
            Управляющий
            <input value={manager} onChange={(event) => setManager(event.target.value)} />
          </label>
          <label>
            Телефон офиса
            <input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+7 7172 00 00 00" />
          </label>
          <label>
            Почта
            <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="office@example.kz" />
          </label>
          <label>
            Приём жителей
            <input value={workingHours} onChange={(event) => setWorkingHours(event.target.value)} />
          </label>
          <label>
            Статус
            <select value={status} onChange={(event) => setStatus(event.target.value as ResidentialComplex["status"])}>
              <option value="active">Активен</option>
              <option value="maintenance">На обслуживании</option>
            </select>
          </label>
          <div className="span2">
            <span className="field-label">Фотография комплекса</span>
            <NewComplexPhotoPicker value={cover} onChange={setCover} />
          </div>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn secondary" onClick={onClose}>
            Отмена
          </button>
          <button className="btn primary">Сохранить</button>
        </div>
      </form>
    </div>
  );
}
