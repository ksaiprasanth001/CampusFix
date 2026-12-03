import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ImagePlus, Lightbulb, LoaderCircle, X } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { issuesApi } from '../services/api';
import { ISSUE_CATEGORIES } from '../utils/formatters';

const INPUT_CLASS =
  'mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10';

export default function ReportIssuePage() {
  const [categories, setCategories] = useState(ISSUE_CATEGORIES);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [building, setBuilding] = useState('');
  const [locationFloor, setLocationFloor] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const fileInput = useRef(null);

  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let active = true;
    issuesApi
      .getMeta()
      .then((res) => {
        if (active && Array.isArray(res?.data?.categories) && res.data.categories.length > 0) {
          setCategories(res.data.categories);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview]
  );

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFieldErrors((prev) => ({ ...prev, photo: 'Upload a JPG, PNG, or WebP image.' }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFieldErrors((prev) => ({ ...prev, photo: 'Image must be 5 MB or smaller.' }));
      return;
    }

    setFieldErrors((prev) => ({ ...prev, photo: undefined }));
    setImageFile(file);
    setPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');

    const nextErrors = {};
    if (title.trim().length < 4 || title.trim().length > 120) {
      nextErrors.title = 'Use 4–120 characters.';
    }
    if (!categories.includes(category)) {
      nextErrors.category = 'Choose a category.';
    }
    if (!building.trim()) {
      nextErrors.building = 'Building is required.';
    }
    if (!location.trim() || location.trim().length < 1) {
      nextErrors.location = 'Room or location is required.';
    }
    if (description.trim().length < 10 || description.trim().length > 2000) {
      nextErrors.description = 'Use 10–2,000 characters.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setPending(true);

    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('category', category);
      formData.append('building', building.trim());
      if (locationFloor.trim()) {
        formData.append('locationFloor', locationFloor.trim());
      }
      formData.append('location', location.trim());
      formData.append('description', description.trim());
      if (imageFile) {
        formData.append('image', imageFile);
      }

      await issuesApi.createIssue(formData);
      setSuccess('Issue submitted successfully. Staff have been notified.');
      setTitle('');
      setCategory('');
      setBuilding('');
      setLocationFloor('');
      setLocation('');
      setDescription('');
      setImageFile(null);
      setPreview(null);
      if (fileInput.current) fileInput.current.value = '';
    } catch (err) {
      setError(err.message || 'We could not submit your report. Please try again.');
      if (err.errors) setFieldErrors(err.errors);
    } finally {
      setPending(false);
    }
  }

  const renderError = (name) =>
    fieldErrors[name] ? (
      <span className="mt-1.5 block text-xs text-red-600">{fieldErrors[name]}</span>
    ) : null;

  return (
    <DashboardLayout active="report">
      <div className="mx-auto max-w-4xl px-4 py-7 sm:px-7 lg:px-9 lg:py-9">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#071a38]">
          Report a campus issue
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Give campus staff the details they need to act quickly.
        </p>

        <div className="mt-7 grid gap-5 lg:grid-cols-[1fr_260px]">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              {success && (
                <div className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                  <div className="flex gap-3">
                    <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
                    <div>
                      <p className="font-bold">Report received</p>
                      <p className="mt-0.5">{success}</p>
                    </div>
                  </div>
                  <Link
                    to="/issues"
                    className="shrink-0 text-xs font-bold text-emerald-800 underline hover:text-emerald-950"
                  >
                    View reports
                  </Link>
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
                  {error}
                </div>
              )}

              <label className="block">
                <span className="text-sm font-bold text-slate-700">Issue title</span>
                <input
                  className={INPUT_CLASS}
                  name="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Projector not working in lecture hall"
                />
                {renderError('title')}
              </label>

              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-bold text-slate-700">Category</span>
                  <select
                    className={INPUT_CLASS}
                    name="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option value="" disabled>
                      Select a category
                    </option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  {renderError('category')}
                </label>

                <label className="block">
                  <span className="text-sm font-bold text-slate-700">Building name</span>
                  <input
                    className={INPUT_CLASS}
                    name="building"
                    value={building}
                    onChange={(e) => setBuilding(e.target.value)}
                    placeholder="e.g. Science Block"
                  />
                  {renderError('building')}
                </label>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-bold text-slate-700">
                    Floor <span className="font-normal text-slate-400">(optional)</span>
                  </span>
                  <input
                    className={INPUT_CLASS}
                    name="locationFloor"
                    value={locationFloor}
                    onChange={(e) => setLocationFloor(e.target.value)}
                    placeholder="e.g. 2nd Floor"
                  />
                </label>

                <label className="block">
                  <span className="text-sm font-bold text-slate-700">
                    Room number or exact location
                  </span>
                  <input
                    className={INPUT_CLASS}
                    name="location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Room 204"
                  />
                  {renderError('location')}
                </label>
              </div>

              <label className="block">
                <span className="text-sm font-bold text-slate-700">Detailed description</span>
                <textarea
                  className={`${INPUT_CLASS} min-h-36 resize-y py-3`}
                  name="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what happened, when you noticed it, and anything staff should know..."
                />
                {renderError('description')}
              </label>

              <div>
                <span className="text-sm font-bold text-slate-700">
                  Photo <span className="font-normal text-slate-400">(optional)</span>
                </span>
                <label
                  className={`relative mt-2 block cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed transition ${
                    preview
                      ? 'h-56 border-slate-200'
                      : 'border-slate-200 bg-slate-50 px-5 py-10 text-center hover:border-blue-300 hover:bg-blue-50'
                  }`}
                >
                  {preview ? (
                    <>
                      <img
                        src={preview}
                        alt="Issue photo preview"
                        className="size-full object-cover"
                      />
                      <span className="absolute bottom-3 left-3 rounded-lg bg-slate-950/70 px-3 py-2 text-xs font-bold text-white backdrop-blur">
                        Click to replace
                      </span>
                      <button
                        type="button"
                        aria-label="Remove photo"
                        onClick={(event) => {
                          event.preventDefault();
                          setPreview(null);
                          setImageFile(null);
                          if (fileInput.current) fileInput.current.value = '';
                        }}
                        className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-slate-950/70 text-white backdrop-blur hover:bg-slate-950"
                      >
                        <X className="size-4" />
                      </button>
                    </>
                  ) : (
                    <span className="flex flex-col items-center">
                      <ImagePlus className="size-7 text-blue-600" />
                      <span className="mt-3 text-sm font-bold text-slate-700">Add a clear photo</span>
                      <span className="mt-1 text-xs text-slate-400">
                        PNG, JPG, or WEBP up to 5 MB
                      </span>
                    </span>
                  )}
                  <input
                    ref={fileInput}
                    className="sr-only"
                    type="file"
                    name="photo"
                    accept="image/*"
                    onChange={handleFileChange}
                  />
                </label>
                {renderError('photo')}
              </div>

              <button
                type="submit"
                disabled={pending}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60"
              >
                {pending && <LoaderCircle className="size-4 animate-spin" />}
                Submit report
              </button>
            </form>
          </div>

          <aside className="h-fit rounded-2xl border border-blue-100 bg-blue-50 p-5">
            <Lightbulb className="size-5 text-blue-600" />
            <h2 className="mt-4 text-sm font-bold text-[#071a38]">Tips for a faster fix</h2>
            <ul className="mt-3 space-y-3 text-xs leading-5 text-slate-600">
              <li>Be specific about the exact location.</li>
              <li>Explain how the issue affects students.</li>
              <li>Add a clear, well-lit photo if possible.</li>
              <li>For emergencies, contact campus security directly.</li>
            </ul>
          </aside>
        </div>
      </div>
    </DashboardLayout>
  );
}
