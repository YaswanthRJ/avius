import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import React, { useState, useCallback } from "react";
import axios from "axios";
import { useDropzone } from "react-dropzone";
import { FiUploadCloud, FiX, FiMusic, FiImage } from "react-icons/fi";

const AudioDropzone = () => {
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    setError(null);
    const file = acceptedFiles[0];

    if (!file) {
      setError("Invalid file type. Please upload an audio file.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("File size too large (max 10MB)");
      return;
    }

    setFile(file);
    setPreview(URL.createObjectURL(file));
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "audio/*": [".mp3", ".wav"],
    },
    maxSize: 10 * 1024 * 1024,
    multiple: false,
  });

  const removeFile = () => {
    setPreview(null);
    setFile(null);
    setError(null);
  };

  const handleSubmit = async () => {
    if (!file) {
      alert("Please select an audio file first!");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setLoading(true);
    try {
      const response = await axios.post(
        "http://localhost:8000/predict_audio",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );
      console.log("Prediction result:", response.data);
    } catch (err) {
      console.error("Error predicting audio:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex flex-col md:flex-row gap-6">
        {/* File Chooser */}
        <div
          {...getRootProps()}
          className={`flex-1 border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors
            ${isDragActive ? "border-blue-500 bg-blue-50 dark:border-blue-700 dark:bg-blue-900" : "border-gray-300 hover:border-gray-400 dark:border-gray-700 dark:bg-gray-800"}
            ${error ? "border-red-500 bg-red-50 dark:border-red-600 dark:bg-red-900" : ""}`}
        >
          <input {...getInputProps()} />

          <div className="flex flex-col items-center space-y-4">
            <FiUploadCloud className={`w-12 h-12 ${error ? "text-red-500" : "text-gray-400 dark:text-gray-300"}`} />

            <div className="space-y-2">
              <p className={`font-medium ${error ? "text-red-600" : "text-gray-600 dark:text-gray-200"}`}>
                {isDragActive ? "Drop it here!" : "Drag & drop an audio file here"}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">or click to browse</p>
            </div>
          </div>
        </div>

        {/* Preview */}
        {preview && file && (
          <div className="flex-1 group relative">
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={removeFile}
                className="p-2 bg-white rounded-full shadow-lg hover:bg-gray-50 dark:bg-gray-700 dark:hover:bg-gray-600 transition-colors"
                title="Remove audio"
              >
                <FiX className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              </button>
            </div>

            <div className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-900 h-64 flex flex-col justify-center">
              <div className="flex items-center space-x-4">
                <FiMusic className="w-12 h-12 text-gray-400 dark:text-gray-300" />
                <div className="text-left">
                  <p className="font-medium text-gray-700 truncate dark:text-gray-200">{file.name}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {(file.size / 1024).toFixed(1)} KB · {file.type.split("/")[1].toUpperCase()}
                  </p>
                </div>
              </div>

              <audio controls className="w-full h-full mt-4">
                <source src={preview} type={file.type} />
                Your browser does not support the audio element.
              </audio>
            </div>
          </div>
        )}
      </div>

      {/* Predict Button */}
      {file && (
        <div className="mt-6 text-center">
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            {loading ? "Predicting..." : "Predict"}
          </button>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mt-4 flex items-center text-red-600 dark:text-red-400">
          <FiX className="w-5 h-5 mr-2" />
          <span className="text-sm">{error}</span>
        </div>
      )}
    </div>
  );
};

const ImageDropzone = () => {
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    setError(null);
    const file = acceptedFiles[0];

    if (!file) {
      setError("Invalid file type. Please upload an image.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("File size too large (max 10MB)");
      return;
    }

    setFile(file);
    setPreview(URL.createObjectURL(file));
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".jpeg", ".jpg", ".png"],
    },
    maxSize: 10 * 1024 * 1024,
    multiple: false,
  });

  const removeFile = () => {
    setPreview(null);
    setFile(null);
    setError(null);
  };

  const handleSubmit = async () => {
    if (!file) {
      setError("Please upload an image first.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await axios.post("http://localhost:8000/predict_image", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      console.log("Prediction Result:", response.data);
    } catch (err) {
      console.error("Error predicting image:", err);
      setError("Failed to predict the image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex flex-col md:flex-row gap-6">
        {/* File Chooser */}
        <div
          {...getRootProps()}
          className={`flex-1 border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors
            ${isDragActive ? "border-blue-500 bg-blue-50 dark:border-blue-700 dark:bg-blue-900" : "border-gray-300 hover:border-gray-400 dark:border-gray-700 dark:bg-gray-800"}
            ${error ? "border-red-500 bg-red-50 dark:border-red-600 dark:bg-red-900" : ""}`}
        >
          <input {...getInputProps()} />

          <div className="flex flex-col items-center space-y-4">
            <FiUploadCloud className={`w-12 h-12 ${error ? "text-red-500" : "text-gray-400 dark:text-gray-300"}`} />

            <div className="space-y-2">
              <p className={`font-medium ${error ? "text-red-600" : "text-gray-600 dark:text-gray-200"}`}>
                {isDragActive ? "Drop it here!" : "Drag & drop image here"}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">or click to browse</p>
            </div>
          </div>
        </div>

        {/* Preview */}
        {preview && file && (
          <div className="flex-1 group relative">
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={removeFile}
                className="p-2 bg-white rounded-full shadow-lg hover:bg-gray-50 dark:bg-gray-700 dark:hover:bg-gray-600 transition-colors"
                title="Remove image"
              >
                <FiX className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              </button>
            </div>

            <div className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-900 h-64">
              <div className="flex items-center space-x-4">
                <FiImage className="w-12 h-12 text-gray-400 dark:text-gray-300" />
                <div className="text-left">
                  <p className="font-medium text-gray-700 truncate dark:text-gray-200">{file.name}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {(file.size / 1024).toFixed(1)} KB · {file.type.split("/")[1].toUpperCase()}
                  </p>
                </div>
              </div>

              <img
                src={preview}
                alt="Preview"
                className="mt-4 rounded-lg object-cover w-full h-64"
              />
            </div>
          </div>
        )}
      </div>

      {/* Submit Button */}
      {file && (
        <div className="mt-6 flex justify-center">
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-blue-300 transition-colors"
          >
            {loading ? "Predicting..." : "Predict"}
          </button>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mt-4 flex items-center text-red-600 dark:text-red-400">
          <FiX className="w-5 h-5 mr-2" />
          <span className="text-sm">{error}</span>
        </div>
      )}
    </div>
  );
};

function Input() {
  return (
    <Tabs defaultValue="imagedrop" className="w-[400px]">
      <TabsList className="flex">
        <TabsTrigger value="imagedrop" className="flex-1 text-center py-2">
          Image
        </TabsTrigger>
        <TabsTrigger value="audiodrop" className="flex-1 text-center py-2">
          Audio
        </TabsTrigger>
      </TabsList>
      <TabsContent value="imagedrop">
        <ImageDropzone />
      </TabsContent>
      <TabsContent value="audiodrop">
        <AudioDropzone />
      </TabsContent>
    </Tabs>
  );
}

export default Input;
