from django.shortcuts import render, redirect
from django.contrib import messages
from config.ratelimit import hit_rate_limit, RATE_LIMIT_MESSAGE
from .models import ContactInfo
from .forms import ContactForm


def contact(request):
    """Контактная страница"""
    contact_info = ContactInfo.objects.first()

    if request.method == "POST":
        allowed, _remaining = hit_rate_limit(request, scope="contact")
        if not allowed:
            messages.error(request, RATE_LIMIT_MESSAGE)
            return redirect("contact:contact")

        form = ContactForm(request.POST)
        if form.is_valid():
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
