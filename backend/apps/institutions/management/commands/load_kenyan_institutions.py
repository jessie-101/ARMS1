
from django.core.management.base import BaseCommand
from apps.institutions.models import Institution


# Official CUE list: 5 November 2026.
# Campus information is retained from the existing project where available.
# Newly added universities use a provisional Main Campus entry.

INSTITUTIONS = [
    # PUBLIC CHARTERED UNIVERSITIES

    ("University of Nairobi", "public", [
        "Main Campus (Nairobi)", "Kikuyu Campus", "Chiromo Campus",
        "Kabete Campus", "Parklands Campus", "Kisumu Campus",
        "Mombasa Campus"
    ]),
    ("Moi University", "public", [
        "Main Campus (Kesses, Eldoret)", "Bomet Campus", "Alupe Campus"
    ]),
    ("Kenyatta University", "public", [
        "Main Campus (Nairobi)", "Ruiru Campus", "Mombasa Campus",
        "Nakuru Campus", "Kitui Campus"
    ]),
    ("Egerton University", "public", ["Main Campus (Njoro)"]),
    ("Jomo Kenyatta University of Agriculture and Technology", "public", [
        "Main Campus (Juja)"
    ]),
    ("Maseno University", "public", ["Main Campus"]),
    ("Masinde Muliro University of Science and Technology", "public", [
        "Main Campus (Kakamega)"
    ]),
    ("Dedan Kimathi University of Technology", "public", [
        "Main Campus (Nyeri)"
    ]),
    ("Chuka University", "public", ["Main Campus (Chuka)"]),
    ("Technical University of Kenya", "public", [
        "Main Campus (Nairobi)"
    ]),
    ("Technical University of Mombasa", "public", [
        "Main Campus (Mombasa)"
    ]),
    ("Pwani University", "public", ["Main Campus (Kilifi)"]),
    ("Kisii University", "public", ["Main Campus (Kisii)"]),
    ("University of Eldoret", "public", ["Main Campus (Eldoret)"]),
    ("Maasai Mara University", "public", ["Main Campus (Narok)"]),
    ("Jaramogi Oginga Odinga University of Science and Technology", "public", [
        "Main Campus (Bondo)"
    ]),
    ("Laikipia University", "public", ["Main Campus (Nyahururu)"]),
    ("South Eastern Kenya University", "public", [
        "Main Campus (Kitui)"
    ]),
    ("Meru University of Science and Technology", "public", [
        "Main Campus (Meru)"
    ]),
    ("Multimedia University of Kenya", "public", [
        "Main Campus (Karen, Nairobi)"
    ]),
    ("University of Kabianga", "public", [
        "Main Campus", "Kericho Campus", "Kapkatet Campus"
    ]),
    ("Karatina University", "public", ["Main Campus (Karatina)"]),
    ("Kibabii University", "public", ["Main Campus (Bungoma)"]),
    ("Rongo University", "public", ["Main Campus (Rongo)"]),
    ("The Co-operative University of Kenya", "public", [
        "Main Campus (Karen, Nairobi)"
    ]),
    ("Taita Taveta University", "public", ["Main Campus (Voi)"]),
    ("Murang'a University of Technology", "public", [
        "Main Campus (Murang'a)"
    ]),
    ("University of Embu", "public", ["Main Campus (Embu)"]),
    ("Machakos University", "public", ["Main Campus (Machakos)"]),
    ("Kirinyaga University", "public", ["Main Campus (Kerugoya)"]),
    ("Garissa University", "public", ["Main Campus (Garissa)"]),
    ("Alupe University", "public", ["Main Campus (Busia)"]),
    ("Kaimosi Friends University", "public", ["Main Campus (Kaimosi)"]),
    ("Tom Mboya University", "public", ["Main Campus"]),
    ("Tharaka University", "public", ["Main Campus (Marimanti)"]),
    ("Bomet University", "public", ["Main Campus (Bomet)"]),

    # PRIVATE CHARTERED UNIVERSITIES

    ("University of Eastern Africa, Baraton", "private", [
        "Main Campus (Nandi County)"
    ]),
    ("Catholic University of Eastern Africa", "private", [
        "Main Campus (Karen, Nairobi)"
    ]),
    ("Daystar University", "private", [
        "Nairobi Campus", "Athi River Campus"
    ]),
    ("Scott Christian University", "private", [
        "Main Campus (Machakos)"
    ]),
    ("United States International University", "private", [
        "Main Campus (Nairobi)"
    ]),
    ("Africa Nazarene University", "private", [
        "Main Campus (Ongata Rongai)"
    ]),
    ("Kenya Methodist University", "private", [
        "Main Campus (Meru)"
    ]),
    ("St. Paul's University", "private", [
        "Main Campus (Limuru)"
    ]),
    ("Pan Africa Christian University", "private", ["Main Campus"]),
    ("Strathmore University", "private", ["Main Campus (Nairobi)"]),
    ("Kabarak University", "private", ["Main Campus (Nakuru County)"]),
    ("Mount Kenya University", "private", [
        "Main Campus (Thika)",
        "Other Campuses (select at institution)"
    ]),
    ("Africa International University", "private", [
        "Main Campus (Nairobi)"
    ]),
    ("Kenya Highlands Evangelical University", "private", [
        "Main Campus (Kericho)"
    ]),
    ("Great Lakes University of Kisumu", "private", [
        "Main Campus (Kisumu)"
    ]),
    ("KCA University", "private", ["Main Campus (Nairobi)"]),
    ("Adventist University of Africa", "private", [
        "Main Campus (Nairobi)"
    ]),
    ("KAG East University", "private", ["Main Campus (Nairobi)"]),
    ("Umma University", "private", ["Main Campus (Kajiado County)"]),
    ("Presbyterian University of East Africa", "private", [
        "Main Campus (Kikuyu)"
    ]),
    ("Aga Khan University", "private", ["Nairobi Campus"]),
    ("Kiriri Women's University of Science and Technology", "private", [
        "Main Campus (Nairobi)"
    ]),
    ("The East African University", "private", [
        "Main Campus (Kajiado/Nairobi area)"
    ]),
    ("Zetech University", "private", [
        "Main Campus (Nairobi/Kiambu)"
    ]),
    ("Lukenya University", "private", [
        "Main Campus (Makueni area)"
    ]),
    ("Management University of Africa", "private", [
        "Main Campus (Nairobi)"
    ]),
    ("Tangaza University", "private", ["Main Campus (Nairobi)"]),
    ("Islamic University of Kenya", "private", [
        "Main Campus (Kisaju, Kajiado County)"
    ]),
    ("Riara University", "private", ["Main Campus (Nairobi)"]),
    ("Uzima University", "private", ["Main Campus"]),
    ("Gretsa University", "private", ["Main Campus (Thika)"]),
    ("Amref International University", "private", [
        "Main Campus (Nairobi)"
    ]),
    ("International Leadership University", "private", [
        "Main Campus (Nairobi)"
    ]),
]


class Command(BaseCommand):
    help = "Load the CUE-listed Kenyan public and private chartered universities."

    def handle(self, *args, **options):
        created = 0
        updated = 0

        for name, ownership, campuses in INSTITUTIONS:
            words = name.replace("&", "and").split()
            base = "".join(
                word[0] for word in words if word
            ).upper()[:12] or "INST"

            code = base
            suffix = 2

            while Institution.objects.filter(
                code=code
            ).exclude(name=name).exists():
                code = f"{base[:9]}{suffix}"
                suffix += 1

            _, was_created = Institution.objects.update_or_create(
                name=name,
                defaults={
                    "code": code,
                    "ownership": ownership,
                    "campuses": campuses,
                    "is_active": True,
                },
            )

            if was_created:
                created += 1
            else:
                updated += 1

        public_count = sum(
            1 for _, ownership, _ in INSTITUTIONS
            if ownership == "public"
        )
        private_count = sum(
            1 for _, ownership, _ in INSTITUTIONS
            if ownership == "private"
        )

        self.stdout.write(
            self.style.SUCCESS(
                f"University directory processed successfully.\n"
                f"Public universities: {public_count}\n"
                f"Private universities: {private_count}\n"
                f"Total universities: {len(INSTITUTIONS)}\n"
                f"Created: {created}\n"
                f"Updated: {updated}"
            )
        )
