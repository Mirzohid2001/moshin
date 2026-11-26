from django.shortcuts import render, redirect
from django.contrib import messages
from config.ratelimit import hit_rate_limit, RATE_LIMIT_MESSAGE
from config.turnstile import TURNSTILE_ERROR_MESSAGE, verify_turnstile
from .models import ContactInfo
from .forms import ContactForm


def contact(request):
    """Контактная страница"""
    contact_info = ContactInfo.objects.first()

    if request.method == "POST":
        form = ContactForm(request.POST)
        if form.is_valid():
            if not verify_turnstile(request):
                messages.error(request, TURNSTILE_ERROR_MESSAGE)
                return redirect("contact:contact")
            allowed, _remaining = hit_rate_limit(request)
            if not allowed:
                messages.error(request, RATE_LIMIT_MESSAGE)
                return redirect("contact:contact")
            form.save()
            messages.success(
                request,
                "Ваше сообщение успешно отправлено! Мы свяжемся с вами в ближайшее время.",
            )
            return redirect("contact:contact")
    else:
        form = ContactForm()

    context = {
        "contact_info": contact_info,
        "form": form,
    }
    return render(request, "contact/contact.html", context)
