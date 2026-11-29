"""Registration, sign-in and the signed-in person's own profile."""
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from .. import config, security
from ..db import tx

router = APIRouter(prefix="/api", tags=["Accounts"])

class Register(BaseModel):
    role: str = Field(pattern="^(patient|doctor)$")
    name: str = Field(min_length=2, max_length=80)
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=120)
    password: str = Field(min_length=8, max_length=100)
    phone: str = Field(default="", max_length=20)
    language: str = "en"
    birth_year: int | None = Field(default=None, ge=1900, le=2026)
    gender: str = Field(default="", max_length=30)
    disabilities: str = Field(default="", max_length=500)
    ongoing_conditions: str = Field(default="", max_length=1000)
    medical_history: str = Field(default="", max_length=3000)
    specialty: str = Field(default="General Medicine", max_length=60)
    registration_no: str = Field(default="", max_length=40)
    accept_terms: bool

class Login(BaseModel):
    email: str = Field(max_length=120)
    password: str = Field(max_length=100)

class ProfileUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    phone: str = Field(default="", max_length=20)
    language: str = "en"
    birth_year: int | None = Field(default=None, ge=1900, le=2026)
    gender: str = Field(default="", max_length=30)
    disabilities: str = Field(default="", max_length=500)
    ongoing_conditions: str = Field(default="", max_length=1000)
    medical_history: str = Field(default="", max_length=3000)
    allergies: str = Field(default="", max_length=300)

def public_user(user: dict) -> dict:
    data = {k: user[k] for k in ("id", "role", "name", "email", "phone", "language", "birth_year", "gender")}
    data["allergies"] = security.decrypt(user["allergies_enc"])
    data["disabilities"] = security.decrypt(user["disabilities_enc"])
    data["ongoing_conditions"] = security.decrypt(user["ongoing_conditions_enc"])
    data["medical_history"] = security.decrypt(user["medical_history_enc"])
    return data

def session_for(user: dict) -> dict:
    return {"token": security.make_token(user["id"], user["role"]), "user": public_user(user)}

@router.post("/auth/register")
def register(body: Register, request: Request):
    security.rate_limit(request, "register", 10)
    if not body.accept_terms:
        raise HTTPException(400, "Accept the terms and privacy notice to create an account.")
    if body.role == "doctor" and not body.registration_no.strip():
        raise HTTPException(400, "Doctors must give their medical registration number.")
    email = body.email.lower()
    with tx() as db:
        if db.execute("SELECT 1 FROM users WHERE email=%s", (email,)).fetchone():
            raise HTTPException(409, "An account with this email already exists. Sign in instead.")
        user = db.execute(
            "INSERT INTO users (role,name,email,password_hash,phone,language,birth_year,gender,disabilities_enc,ongoing_conditions_enc,medical_history_enc,terms_version) "
            "VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING *",
            (body.role, body.name.strip(), email, security.hash_password(body.password), body.phone,
             body.language, body.birth_year, body.gender.strip(), security.encrypt(body.disabilities.strip()), security.encrypt(body.ongoing_conditions.strip()), security.encrypt(body.medical_history.strip()), config.TERMS_VERSION)).fetchone()
        if body.role == "doctor":
            db.execute("INSERT INTO doctors (user_id, specialty, registration_no) VALUES (%s,%s,%s)",
                       (user["id"], body.specialty, body.registration_no.strip()))
    return session_for(user)

@router.post("/auth/login")
def login(body: Login, request: Request):
    security.rate_limit(request, "login", 20)
    with tx() as db:
        user = db.execute("SELECT * FROM users WHERE email=%s", (body.email.lower().strip(),)).fetchone()
    if not user or not security.check_password(body.password, user["password_hash"]):
        raise HTTPException(401, "Email or password is incorrect.")
    return session_for(user)

@router.post("/auth/demo/{role}")
def demo_login(role: str):
    """One-tap sample accounts so reviewers can try both sides. Disable with DEMO_MODE=false."""
    emails = {"patient": "patient@demo.nlpulse.app", "doctor": "doctor@demo.nlpulse.app"}
    if not config.DEMO_MODE or role not in emails:
        raise HTTPException(404, "Demo accounts are turned off.")
    with tx() as db:
        user = db.execute("SELECT * FROM users WHERE email=%s", (emails[role],)).fetchone()
    if not user:
        raise HTTPException(404, "Demo account not found.")
    return session_for(user)

@router.get("/me")
def me(user=Depends(security.current_user)):
    return public_user(user)

@router.put("/me")
def update_me(body: ProfileUpdate, user=Depends(security.current_user)):
    with tx() as db:
        row = db.execute(
            "UPDATE users SET name=%s, phone=%s, language=%s, birth_year=%s, gender=%s, allergies_enc=%s, disabilities_enc=%s, ongoing_conditions_enc=%s, medical_history_enc=%s WHERE id=%s RETURNING *",
            (body.name.strip(), body.phone, body.language, body.birth_year, body.gender.strip(),
             security.encrypt(body.allergies.strip()), security.encrypt(body.disabilities.strip()), security.encrypt(body.ongoing_conditions.strip()), security.encrypt(body.medical_history.strip()), user["id"])).fetchone()
    return public_user(row)
