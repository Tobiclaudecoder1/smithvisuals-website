"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";
import SlotPicker from "@/components/booking/slot-picker";
import BookingForm from "@/components/booking/booking-form";
import { CheckCircle2, Clock, MapPin } from "lucide-react";

type Service = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  duration_minutes: number | null;
  price: number | null;
  location: string | null;
  auth_requirement: string;
  booking_number_required: boolean;
};

type Slot = {
  id: string;
  start_time: string;
  end_time: string;
  capacity: number;
  booked_count: number;
};

type BookingPageClientProps = {
  services: Service[];
  isAuthenticated: boolean;
};

function formatPrice(price: number) {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(price);
}

function formatSlotLabel(slot: Slot) {
  const start = new Date(slot.start_time);
  const end = new Date(slot.end_time);
  const dateStr = start.toLocaleDateString("de-DE", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const startTime = start.toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const endTime = end.toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${dateStr}, ${startTime} - ${endTime}`;
}

type Step = "select-service" | "select-slot" | "fill-form" | "success";

export default function BookingPageClient({
  services,
  isAuthenticated,
}: BookingPageClientProps) {
  const [step, setStep] = useState<Step>("select-service");
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);

  const handleServiceSelect = (service: Service) => {
    setSelectedService(service);
    setSelectedSlot(null);
    setStep("select-slot");
  };

  const handleSlotSelect = (slot: Slot) => {
    setSelectedSlot(slot);
    setStep("fill-form");
  };

  const handleBack = () => {
    if (step === "fill-form") {
      setSelectedSlot(null);
      setStep("select-slot");
    } else if (step === "select-slot") {
      setSelectedService(null);
      setSelectedSlot(null);
      setStep("select-service");
    }
  };

  const handleSuccess = () => {
    setStep("success");
  };

  const handleReset = () => {
    setSelectedService(null);
    setSelectedSlot(null);
    setStep("select-service");
  };

  if (step === "success") {
    return (
      <InViewLift>
        <Card className="mx-auto max-w-lg border-green-200 bg-green-50/50 dark:border-green-900 dark:bg-green-950/20">
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <CheckCircle2 className="h-12 w-12 text-green-600 dark:text-green-400" />
            <div className="space-y-2">
              <h2 className="text-xl font-semibold">Buchung bestätigt!</h2>
              <p className="text-sm text-muted-foreground">
                Deine Buchung für <strong>{selectedService?.name}</strong> wurde
                erfolgreich erstellt. Du erhältst in Kürze eine Bestätigung per
                E-Mail.
              </p>
              {selectedSlot && (
                <p className="text-sm font-medium">
                  {formatSlotLabel(selectedSlot)}
                </p>
              )}
            </div>
            <Button onClick={handleReset} variant="outline" className="mt-4">
              Weitere Buchung
            </Button>
          </CardContent>
        </Card>
      </InViewLift>
    );
  }

  return (
    <div className="space-y-8">
      {/* Step indicator */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className={step === "select-service" ? "font-medium text-foreground" : ""}>
          1. Service
        </span>
        <span>/</span>
        <span className={step === "select-slot" ? "font-medium text-foreground" : ""}>
          2. Termin
        </span>
        <span>/</span>
        <span className={step === "fill-form" ? "font-medium text-foreground" : ""}>
          3. Buchen
        </span>
      </div>

      {/* Step: Select service */}
      {step === "select-service" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service, index) => (
            <InViewLift key={service.id} delayMs={index * 80}>
              <Card
                className="cursor-pointer transition-shadow hover:shadow-md"
                onClick={() => handleServiceSelect(service)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{service.name}</CardTitle>
                    {service.price != null && service.price > 0 && (
                      <Badge variant="secondary">
                        {formatPrice(service.price)}
                      </Badge>
                    )}
                  </div>
                  {service.auth_requirement === "registered_users" && (
                    <Badge variant="outline" className="w-fit">
                      Anmeldung erforderlich
                    </Badge>
                  )}
                  {service.description && (
                    <CardDescription className="line-clamp-2">
                      {service.description}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    {service.duration_minutes != null && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {service.duration_minutes} Min.
                      </span>
                    )}
                    {service.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {service.location}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </InViewLift>
          ))}
        </div>
      )}

      {/* Step: Select slot */}
      {step === "select-slot" && selectedService && (
        <InViewLift>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={handleBack}>
                Zurück
              </Button>
              <span className="text-sm text-muted-foreground">
                {selectedService.name}
              </span>
            </div>
            <SlotPicker
              serviceSlug={selectedService.slug}
              selectedSlot={selectedSlot}
              onSlotSelect={handleSlotSelect}
            />
          </div>
        </InViewLift>
      )}

      {/* Step: Fill form */}
      {step === "fill-form" && selectedService && selectedSlot && (
        <InViewLift>
          <div className="mx-auto max-w-lg">
            <BookingForm
              serviceId={selectedService.id}
              serviceName={selectedService.name}
              slotId={selectedSlot.id}
              slotLabel={formatSlotLabel(selectedSlot)}
              authRequirement={selectedService.auth_requirement}
              isAuthenticated={isAuthenticated}
              bookingNumberRequired={selectedService.booking_number_required}
              onSuccess={handleSuccess}
              onBack={handleBack}
            />
          </div>
        </InViewLift>
      )}
    </div>
  );
}
