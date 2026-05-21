import { 
  useListPendingUsers, 
  useApproveUser, 
  useRejectUser, 
  getListPendingUsersQueryKey,
  useListPhotos,
  useDeletePhoto,
  getListPhotosQueryKey,
  useCreatePhoto,
  useGetGalleryStats,
  getGetGalleryStatsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useUpload } from "@workspace/object-storage-web";
import { resolveImageUrl } from "@/lib/imageUrl";

export default function Admin() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: pendingUsers, isLoading: isLoadingUsers } = useListPendingUsers();
  const { data: photos, isLoading: isLoadingPhotos } = useListPhotos();
  const { data: stats } = useGetGalleryStats();
  
  const approveUser = useApproveUser();
  const rejectUser = useRejectUser();
  const deletePhoto = useDeletePhoto();
  const createPhoto = useCreatePhoto();

  const [isAddPhotoOpen, setIsAddPhotoOpen] = useState(false);
  const [newPhoto, setNewPhoto] = useState({ title: "", description: "" });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { uploadFile, isUploading } = useUpload();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleApprove = (id: number) => {
    approveUser.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "User approved" });
        queryClient.invalidateQueries({ queryKey: getListPendingUsersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetGalleryStatsQueryKey() });
      }
    });
  };

  const handleReject = (id: number) => {
    rejectUser.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "User rejected" });
        queryClient.invalidateQueries({ queryKey: getListPendingUsersQueryKey() });
      }
    });
  };

  const handleDeletePhoto = (id: number) => {
    if (confirm("Are you sure you want to delete this photo?")) {
      deletePhoto.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Photo deleted" });
          queryClient.invalidateQueries({ queryKey: getListPhotosQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetGalleryStatsQueryKey() });
        }
      });
    }
  };

  const handleAddPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast({ title: "Please select an image", variant: "destructive" });
      return;
    }

    const uploaded = await uploadFile(selectedFile);
    if (!uploaded) {
      toast({ title: "Upload failed", description: "Could not upload image.", variant: "destructive" });
      return;
    }

    createPhoto.mutate(
      { data: { title: newPhoto.title, description: newPhoto.description, imageUrl: uploaded.objectPath } },
      {
        onSuccess: () => {
          toast({ title: "Photo added successfully" });
          setIsAddPhotoOpen(false);
          setNewPhoto({ title: "", description: "" });
          setSelectedFile(null);
          setPreviewUrl(null);
          if (fileInputRef.current) fileInputRef.current.value = "";
          queryClient.invalidateQueries({ queryKey: getListPhotosQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetGalleryStatsQueryKey() });
        },
        onError: () => {
          toast({ title: "Failed to save photo", variant: "destructive" });
        }
      }
    );
  };

  const isSubmitting = isUploading || createPhoto.isPending;

  return (
    <div className="max-w-7xl mx-auto w-full px-6 py-12">
      <div className="flex justify-between items-end mb-10">
        <div>
          <h1 className="font-serif text-4xl text-foreground mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground font-sans">Manage users and gallery content.</p>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
          <Card className="bg-card shadow-sm border-card-border">
            <CardHeader className="pb-2">
              <CardTitle className="font-sans text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Photos</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-serif text-4xl text-primary">{stats.totalPhotos}</p>
            </CardContent>
          </Card>
          <Card className="bg-card shadow-sm border-card-border">
            <CardHeader className="pb-2">
              <CardTitle className="font-sans text-sm font-medium text-muted-foreground uppercase tracking-wider">Approved Friends</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-serif text-4xl text-primary">{stats.totalApprovedUsers}</p>
            </CardContent>
          </Card>
          <Card className="bg-card shadow-sm border-card-border">
            <CardHeader className="pb-2">
              <CardTitle className="font-sans text-sm font-medium text-muted-foreground uppercase tracking-wider">Pending Requests</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-serif text-4xl text-primary">{stats.totalPendingUsers}</p>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="users" className="w-full">
        <TabsList className="mb-8 p-1 bg-muted/50 rounded-lg">
          <TabsTrigger value="users" className="font-sans font-medium text-base px-6 py-2 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm">Pending Users</TabsTrigger>
          <TabsTrigger value="photos" className="font-sans font-medium text-base px-6 py-2 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm">Manage Photos</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="focus-visible:outline-none border-none p-0">
          {isLoadingUsers ? (
            <div className="space-y-4">
              {[1, 2].map(i => <div key={i} className="h-20 bg-muted animate-pulse rounded-xl"></div>)}
            </div>
          ) : pendingUsers && pendingUsers.length > 0 ? (
            <div className="grid gap-4">
              {pendingUsers.map(user => (
                <div key={user.id} className="flex items-center justify-between p-6 bg-card rounded-xl border border-card-border shadow-sm">
                  <div>
                    <h3 className="font-serif text-xl text-foreground">{user.name || "Unknown"}</h3>
                    <p className="text-muted-foreground text-sm">{user.email}</p>
                  </div>
                  <div className="flex gap-3">
                    <Button 
                      variant="outline" 
                      onClick={() => handleReject(user.id)}
                      disabled={rejectUser.isPending || approveUser.isPending}
                      className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      data-testid={`button-reject-${user.id}`}
                    >
                      Reject
                    </Button>
                    <Button 
                      onClick={() => handleApprove(user.id)}
                      disabled={rejectUser.isPending || approveUser.isPending}
                      data-testid={`button-approve-${user.id}`}
                    >
                      Approve
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-card rounded-xl border border-card-border">
              <p className="font-serif text-xl text-muted-foreground">No pending users right now.</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="photos" className="focus-visible:outline-none border-none p-0">
          <div className="mb-6 flex justify-end">
            <Dialog open={isAddPhotoOpen} onOpenChange={(open) => { setIsAddPhotoOpen(open); if (!open) { setSelectedFile(null); setPreviewUrl(null); setNewPhoto({ title: "", description: "" }); } }}>
              <DialogTrigger asChild>
                <Button className="font-sans" data-testid="button-add-photo">Add New Photo</Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[460px]">
                <DialogHeader>
                  <DialogTitle className="font-serif text-2xl">Add a Photo</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddPhoto} className="space-y-6 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Title</Label>
                    <Input id="title" required value={newPhoto.title} onChange={e => setNewPhoto({...newPhoto, title: e.target.value})} data-testid="input-photo-title" />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="image">Image</Label>
                    <div
                      className="relative border-2 border-dashed border-muted-foreground/30 rounded-xl overflow-hidden cursor-pointer hover:border-primary/50 transition-colors"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {previewUrl ? (
                        <img src={previewUrl} alt="Preview" className="w-full h-48 object-cover" />
                      ) : (
                        <div className="flex flex-col items-center justify-center h-48 gap-2 text-muted-foreground">
                          <svg className="w-10 h-10 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span className="font-sans text-sm">Click to choose a photo</span>
                          <span className="font-sans text-xs opacity-60">JPG, PNG, WEBP, GIF</span>
                        </div>
                      )}
                    </div>
                    <input
                      ref={fileInputRef}
                      id="image"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleFileChange}
                      data-testid="input-photo-file"
                    />
                    {selectedFile && (
                      <p className="text-xs text-muted-foreground font-sans truncate">{selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB)</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description (optional)</Label>
                    <Textarea id="description" value={newPhoto.description} onChange={e => setNewPhoto({...newPhoto, description: e.target.value})} data-testid="input-photo-desc" />
                  </div>

                  <Button type="submit" className="w-full" disabled={isSubmitting || !selectedFile} data-testid="button-submit-photo">
                    {isUploading ? "Uploading…" : createPhoto.isPending ? "Saving…" : "Add to Gallery"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {isLoadingPhotos ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map(i => <div key={i} className="aspect-square bg-muted animate-pulse rounded-xl"></div>)}
            </div>
          ) : photos && photos.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {photos.map(photo => (
                <div key={photo.id} className="group relative aspect-square rounded-xl overflow-hidden shadow-sm bg-card border border-card-border" data-testid={`admin-photo-${photo.id}`}>
                  <img src={resolveImageUrl(photo.imageUrl)} alt={photo.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-4">
                    <div className="text-white">
                      <h4 className="font-serif text-lg truncate">{photo.title}</h4>
                    </div>
                    <Button 
                      variant="destructive" 
                      size="sm" 
                      className="w-full"
                      onClick={() => handleDeletePhoto(photo.id)}
                      disabled={deletePhoto.isPending}
                      data-testid={`button-delete-${photo.id}`}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-card rounded-xl border border-card-border">
              <p className="font-serif text-xl text-muted-foreground">No photos yet.</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
