from django.contrib import admin
from .models import ContactMessage, ContactInfo, FormRateBucket


@admin.register(FormRateBucket)
class FormRateBucketAdmin(admin.ModelAdmin):
    list_display = ["ip", "scope", "day", "count", "updated_at"]
    list_filter = ["day", "scope"]
    search_fields = ["ip"]
    readonly_fields = ["updated_at"]
    ordering = ["-day", "-updated_at"]


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ['name', 'email', 'subject', 'is_read', 'created_at']
    list_editable = ['is_read']
    list_filter = ['is_read', 'created_at']
    search_fields = ['name', 'email', 'subject', 'message']
    readonly_fields = ['created_at']
    ordering = ['-created_at']

@admin.register(ContactInfo)
class ContactInfoAdmin(admin.ModelAdmin):
    list_display = ['address', 'phone', 'email']
    fieldsets = (
        ('Контактная информация', {
            'fields': ('address', 'phone', 'email', 'working_hours')
        }),
        ('Карта', {
            'fields': ('map_embed',),
            'description': 'Вставьте HTML код карты (например, Google Maps)'
        }),
    )
