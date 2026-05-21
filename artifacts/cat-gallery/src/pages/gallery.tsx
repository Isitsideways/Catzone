import { useListPhotos, useGetGalleryStats } from "@workspace/api-client-react";
import { useState } from "react";
import { resolveImageUrl } from "@/lib/imageUrl";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogClose } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

export default function Gallery() {
  const { data: photos, isLoading: isLoadingPhotos } = useListPhotos();
  const { data: stats } = useGetGalleryStats();
  const [selectedPhoto, setSelectedPhoto] = useState<number | null>(null);

  const activePhoto = photos?.find(p => p.id === selectedPhoto);

  return (
    <div className="max-w-7xl mx-auto w-full px-6 py-12">
      <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="font-serif text-4xl text-foreground mb-2">The Gallery</h1>
          <p className="text-muted-foreground font-sans text-lg">
            A collection of warm memories and soft paws.
          </p>
        </div>
        {stats && (
          <div className="flex items-center gap-4 text-sm font-medium text-primary bg-primary/5 px-4 py-2 rounded-full">
            <span>{stats.totalPhotos} Photos</span>
            <span className="w-1 h-1 rounded-full bg-primary/30"></span>
            <span>{stats.totalApprovedUsers} Friends</span>
          </div>
        )}
      </header>

      {isLoadingPhotos ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="aspect-square bg-muted rounded-xl animate-pulse"></div>
          ))}
        </div>
      ) : photos && photos.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
          {photos.map(photo => (
            <div 
              key={photo.id} 
              className="group relative aspect-square cursor-pointer overflow-hidden rounded-xl shadow-sm hover:shadow-xl transition-all duration-300"
              onClick={() => setSelectedPhoto(photo.id)}
              data-testid={`card-photo-${photo.id}`}
            >
              <img 
                src={resolveImageUrl(photo.imageUrl)} 
                alt={photo.title} 
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <div className="absolute bottom-0 left-0 p-6 w-full text-white">
                  <h3 className="font-serif text-xl mb-1">{photo.title}</h3>
                  <p className="text-white/80 text-sm font-medium">by {photo.uploadedByName}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-card rounded-2xl border border-card-border">
          <p className="font-serif text-2xl text-muted-foreground">The gallery is feeling a little empty.</p>
        </div>
      )}

      <Dialog open={selectedPhoto !== null} onOpenChange={(open) => !open && setSelectedPhoto(null)}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden bg-transparent border-none shadow-none" aria-describedby={undefined}>
          <VisuallyHidden>
            <DialogTitle>View Photo</DialogTitle>
            <DialogDescription>A photo of a cat</DialogDescription>
          </VisuallyHidden>
          {activePhoto && (
            <div className="relative bg-background rounded-xl overflow-hidden shadow-2xl">
              <img 
                src={resolveImageUrl(activePhoto.imageUrl)} 
                alt={activePhoto.title} 
                className="w-full max-h-[70vh] object-contain bg-black/5" 
              />
              <div className="p-6 bg-background">
                <h2 className="font-serif text-3xl mb-2 text-foreground">{activePhoto.title}</h2>
                <div className="flex justify-between items-start gap-4">
                  {activePhoto.description && (
                    <p className="text-foreground/80 font-sans text-lg max-w-2xl">{activePhoto.description}</p>
                  )}
                  <div className="text-sm font-medium text-muted-foreground whitespace-nowrap pt-1">
                    Uploaded by <span className="text-primary">{activePhoto.uploadedByName}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}