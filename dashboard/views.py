from django.conf import settings
from django.http import FileResponse
from django.contrib.auth.decorators import login_required


@login_required
def dashboard(request):
    return FileResponse(
        (settings.BASE_DIR / "index.html").open("rb"),
        content_type="text/html; charset=utf-8",
    )
