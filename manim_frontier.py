"""
ManimCE script: "الحدود الفعالة لماركويتز" (Markowitz Efficient Frontier)
مدة الفيديو: ~60 ثانية
مشاهد:
  1. محاور مخاطرة/عائد
  2. نقاط محافظ عشوائية تظهر تدريجياً
  3. القوس الذهبي (الحدود الفعالة) يرسم نفسه
  4. نقطة أفضل شارب (Sharpe) تتوهج

متطلبات التشغيل:
  - Manim Community Edition (manimce)
  - Python 3.9+
  - تشغيل: manim -qh manim_frontier.py MarkowitzFrontier
"""

from manim import *
import numpy as np

# ── إعدادات عامة ──────────────────────────────────────────────
config.frame_rate = 30
config.pixel_width = 1920
config.pixel_height = 1080

# بذرة عشوائية ثابتة لإعادة إنتاج نفس النقاط
np.random.seed(42)


# ── دوال مساعدة: توليد نقاط المحافظ + الحد الفعال ────────────
def generate_random_portfolios(n=300):
    """
    يولد n محفظة عشوائية بأوزان موزعة على 4 أصول،
    ويعيد (المخاطر، العائد) لكل محفظة.
    """
    # معلمات الأصول: (العائد المتوقع، الانحراف المعياري)
    mu = np.array([0.08, 0.12, 0.15, 0.20])      # عوائد متوقعة
    sigma = np.array([0.10, 0.18, 0.22, 0.30])    # مخاطر الأصول
    corr = np.array([                               # مصفوفة الارتباط
        [1.00, 0.30, 0.20, 0.10],
        [0.30, 1.00, 0.40, 0.20],
        [0.20, 0.40, 1.00, 0.30],
        [0.10, 0.20, 0.30, 1.00],
    ])
    cov = np.outer(sigma, sigma) * corr             # مصفوفة التباين-التباين المشترك

    risks = []
    returns = []
    for _ in range(n):
        w = np.random.dirichlet(np.ones(4))         # أوزان موجبة مجموعها 1
        port_return = w @ mu
        port_risk = np.sqrt(w @ cov @ w)
        risks.append(port_risk)
        returns.append(port_return)
    return np.array(risks), np.array(returns)


def efficient_frontier_curve(n_points=200):
    """
    يحسب الحد الفعال التحليلي (منحنى ماركويتز) لأصولين فقط
    لتبسيط الرسم: نختار أصلين متطرفين ونرسم القطع المكافئ.
    """
    # نقطتا الطرف: أقل مخاطر وأعلى عائد
    mu = np.array([0.08, 0.20])
    sigma = np.array([0.10, 0.30])
    rho = 0.20
    cov = np.array([[sigma[0]**2, rho*sigma[0]*sigma[1]],
                    [rho*sigma[0]*sigma[1], sigma[1]**2]])

    # معادلة الحد الفعال لمحفظة من أصلين:
    # sigma_p^2 = w^2*σ1^2 + (1-w)^2*σ2^2 + 2*w*(1-w)*ρ*σ1*σ2
    # mu_p = w*μ1 + (1-w)*μ2
    w_vals = np.linspace(0, 1, n_points)
    risks = []
    returns = []
    for w in w_vals:
        mu_p = w * mu[0] + (1 - w) * mu[1]
        var_p = (w**2 * sigma[0]**2 +
                 (1 - w)**2 * sigma[1]**2 +
                 2 * w * (1 - w) * rho * sigma[0] * sigma[1])
        risks.append(np.sqrt(var_p))
        returns.append(mu_p)
    return np.array(risks), np.array(returns)


def find_max_sharpe(risks, returns, rf=0.02):
    """يجد نقطة المحفظة ذات أعلى نسبة شارب (Sharpe Ratio)."""
    sharpe = (returns - rf) / risks
    idx = np.argmax(sharpe)
    return risks[idx], returns[idx], sharpe[idx]


# ── بيانات محسوبة مسبقاً ──────────────────────────────────────
RANDOM_RISKS, RANDOM_RETURNS = generate_random_portfolios(300)
EF_RISKS, EF_RETURNS = efficient_frontier_curve(200)
MAX_SR_RISK, MAX_SR_RETURN, MAX_SR_VAL = find_max_sharpe(EF_RISKS, EF_RETURNS)


# ── المشهد الرئيسي ───────────────────────────────────────────
class MarkowitzFrontier(Scene):
    """مشهد واحد 60 ثانية يعرض الحدود الفعالة لماركويتز."""

    def construct(self):
        # ── 1. محاور مخاطرة/عائد ─────────────────────────────
        axes = Axes(
            x_range=[0, 0.35, 0.05],
            y_range=[0, 0.25, 0.05],
            x_length=10,
            y_length=6,
            axis_config={
                "include_numbers": False,
                "font_size": 28,
                "color": GREY_B,
            },
            tips=False,
        )

        # تسميات المحاور (Text بدل Tex — بلا LaTeX ويعمل بأي بيئة)
        x_label = axes.get_x_axis_label(Text("Risk (σ)", font="IBM Plex Sans Arabic").scale(0.9), edge=DOWN, direction=DOWN, buff=0.4)
        x_label.shift(DOWN * 0.45)
        y_label = axes.get_y_axis_label(Text("Return (μ)", font="IBM Plex Sans Arabic").scale(0.9), edge=LEFT, direction=LEFT, buff=0.4)
        y_label.rotate(PI/2)
        y_label.shift(LEFT * 0.55)
        # أرقام النقاط بـText الصريح (DecimalNumber يستدعي LaTeX داخلياً — نتجنبه)
        tick_lbls = VGroup()
        for xv in [0.05, 0.10, 0.15, 0.20, 0.25, 0.30]:
            tick_lbls.add(Text(f"{xv:.2f}", font_size=20, color=GREY_B, font="IBM Plex Sans Arabic").next_to(axes.coords_to_point(xv, 0), DOWN, buff=0.18))
        for yv in [0.05, 0.10, 0.15, 0.20]:
            tick_lbls.add(Text(f"{yv:.2f}", font_size=20, color=GREY_B, font="IBM Plex Sans Arabic").next_to(axes.coords_to_point(0, yv), LEFT, buff=0.18))
        tick_lbls.add(Text("0", font_size=20, color=GREY_B, font="IBM Plex Sans Arabic").next_to(axes.coords_to_point(0, 0), DL, buff=0.15))

        # عنوان أعلى الشاشة (عربي — Text بخط IBM Plex، صفر LaTeX)
        title = Text("الحدود الفعالة لماركويتز", font_size=48, color=WHITE, font="IBM Plex Sans Arabic")
        title.to_edge(UP, buff=0.5)

        self.play(Write(title), run_time=1.0)
        self.play(Create(axes), Write(x_label), Write(y_label), FadeIn(tick_lbls), run_time=2.0)
        self.wait(0.5)

        # ── 2. نقاط محافظ عشوائية تظهر تدريجياً ──────────────
        # نحول إحداثيات البيانات إلى إحداثيات المحاور
        random_dots = VGroup(*[
            Dot(
                axes.coords_to_point(r, mu),
                radius=0.035,
                color=BLUE_C,
                fill_opacity=0.6,
            )
            for r, mu in zip(RANDOM_RISKS, RANDOM_RETURNS)
        ])

        # أنيميشن ظهور متتالي (LaggedStart)
        self.play(
            LaggedStart(*[FadeIn(dot, scale=0.5) for dot in random_dots],
                        lag_ratio=0.008, run_time=8.0)
        )
        self.wait(0.5)

        # ── 3. القوس الذهبي (الحدود الفعالة) يرسم نفسه ────────
        ef_points = [axes.coords_to_point(r, mu) for r, mu in zip(EF_RISKS, EF_RETURNS)]
        ef_curve = VMobject()
        ef_curve.set_points_smoothly(ef_points)
        ef_curve.set_stroke(GOLD, width=5, opacity=0.95)

        # تسمية المنحنى
        ef_label = Text("Efficient Frontier", font_size=30, color=GOLD)
        ef_label.next_to(ef_curve.point_from_proportion(0.6), UP + RIGHT, buff=0.3)

        self.play(Create(ef_curve), run_time=4.0, rate_func=linear)
        self.play(FadeIn(ef_label, shift=UP * 0.2), run_time=0.8)
        self.wait(0.5)

        # ── 4. نقطة أفضل شارب تتوهج ───────────────────────────
        max_sr_dot = Dot(
            axes.coords_to_point(MAX_SR_RISK, MAX_SR_RETURN),
            radius=0.12,
            color=RED,
            fill_opacity=1.0,
            z_index=10,
        )

        # حلقة توهج (Glow effect) — عدة دوائر متضخمة تتلاشى
        glow_rings = VGroup(*[
            Circle(
                radius=0.12 * (1.5 + i * 0.6),
                color=RED,
                stroke_width=3 - i * 0.8,
                stroke_opacity=0.4 - i * 0.1,
            ).move_to(max_sr_dot.get_center())
            for i in range(4)
        ])

        # تسمية نقطة شارب
        sr_label = VGroup(
            Text("Max Sharpe", font_size=28, color=RED),
            Text(f"SR = {MAX_SR_VAL:.2f}", font_size=24, color=RED),
        ).arrange(DOWN, buff=0.1)
        sr_label.next_to(max_sr_dot, DOWN + RIGHT, buff=0.35)

        # أنيميشن التوهج المتكرر
        self.play(FadeIn(max_sr_dot, scale=1.5), run_time=0.6)
        self.play(FadeIn(sr_label, shift=UP * 0.2), run_time=0.5)

        # نبضات توهج (3 دورات)
        for _ in range(3):
            self.play(
                *[ring.animate.scale(1.6).set_stroke(opacity=0) for ring in glow_rings],
                run_time=1.0, rate_func=there_and_back
            )
            self.play(
                *[ring.animate.scale(1/1.6).set_stroke(opacity=0.4) for ring in glow_rings],
                run_time=0.1, rate_func=linear
            )

        # ── نهاية: تثبيت الإطار النهائي ────────────────────────
        self.wait(2.0)


# ── نقطة دخول للاختبار السريع ────────────────────────────────
if __name__ == "__main__":
    # يسمح بتشغيل: python manim_frontier.py
    # سيعرض نافذة المعاينة (preview) لأننا نستخدم -p في سطر الأوامر عادةً.
    pass