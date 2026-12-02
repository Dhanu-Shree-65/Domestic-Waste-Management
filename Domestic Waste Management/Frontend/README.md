# EcoWaste - PRJ_284 Domestic Waste Management (Frontend)

Pure HTML, CSS and JavaScript. No build step, no dependencies.

## Run
Open `index.html`, or serve the folder: `python -m http.server 5500` then visit http://localhost:5500

Demo mode is available (`js/config.js` -> `USE_MOCK: true`): data lives in the browser, any email/password logs in,
an email containing "admin" opens the admin panel.

## Run the real classifier
The frontend is configured for the FastAPI backend by default. Start it from `Backend`:

```powershell
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

The first classification loads the pinned, locally-run
[OWL-ViT base patch32](https://huggingface.co/google/owlvit-base-patch32) zero-shot
object detector (Apache-2.0). Its weights are cached locally; uploaded photos and
camera frames are sent only to this project's backend. To download and verify the
model before opening the classifier, run from `Backend`:

```powershell
python prepare_model.py
```

One image can return multiple distinct detections, each sorted into exactly one of
`Wet/Organic`, `Dry/Recyclable`, `E-Waste`, or `Hazardous/Sanitary`. The API payload
contains `total_items_detected`, `categories_present`, and `detections`; every
detection has `item_name`, `category`, `confidence` (`High`, `Medium`, or `Low`),
and `disposal_note`. Confidence is a detector-score band, not a guarantee of
correct identification or local recycling acceptance. Review uncertain results
and follow local hazardous-waste and recycling guidance.

To use the browser-only demo instead, set `USE_MOCK: true` in `js/config.js`.
Authenticated calls send `Authorization: Bearer <token>`. Errors: JSON `{ "detail": "message" }`.

| Method | Path | Body / Query | Response |
|---|---|---|---|
| POST | /auth/register | `{name,email,password}` | `{token,user:{name,email,role}}` |
| POST | /auth/login | `{email,password}` | `{token,user:{name,email,role}}` (role: `user` or `admin`) |
| GET | /user/stats | | `{total,week,recyclable,nonRecyclable}` |
| GET | /classifier/status | | `{categories,category_count,model_id,model_loaded,item_labels}` |
| POST | /classify | multipart field `image` (JPG/PNG, max 10MB) | `{id,image_url,total_items_detected,categories_present,detections[]}` |
| POST | /classify/live | multipart field `image` (JPG/PNG, max 10MB) | `{total_items_detected,categories_present,detections[]}` |
| GET | /classifications?limit=n | | `[{id,item,category,confidence,confidence_level,date,image_url}]` (current user) |
| GET | /classifications/{id} | | all detections from the image |
| GET | /bins | | `[{id,name,area,distance,type,status}]` |
| GET | /guides | | `[{id,icon,title,text}]` |
| GET | /admin/stats | | `{total,users,recyclable,nonRecyclable}` (percent for last two) |
| GET | /admin/weekly | | `{labels[7],degradable[7],nonDegradable[7]}` |
| GET | /admin/users | | `[{id,name,email,role,joined}]` |
| GET | /admin/classifications | | `[{id,item,user,category,confidence,date}]` |

Each classification history row stores one detected item. Opening a row shows every
detection from its source image; older records keep their original categories.

## Structure
```
Frontend/
  index.html  login.html  register.html
  dashboard.html  classify.html  result.html  history.html  bins.html  guides.html  profile.html
  admin.html  admin-classifications.html  admin-users.html
  css/style.css
  js/ config, icons, auth, api, mock, layout, uploader + one script per page
```
